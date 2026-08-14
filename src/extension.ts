import * as vscode from 'vscode';

const OLLAMA_URL = 'http://localhost:11434/api/generate';

const DEFAULT_MODEL = 'qwen2.5-coder:3b';

const DEBOUNCE_MS = 200;
const CONTEXT_LINES_BEFORE = 10;
const CONTEXT_LINES_AFTER = 5;
const MAX_TOKENS = 20;

let debounceTimer: NodeJS.Timeout | undefined;
let currentController: AbortController | undefined;


// ─────────────────────────────────────────────
// Completion cleanup
// ─────────────────────────────────────────────

function removePrefixOverlap(
    prefix: string,
    completion: string
): string {

    const maxLength = Math.min(
        prefix.length,
        completion.length
    );

    for (let length = maxLength; length > 0; length--) {

        const prefixEnd = prefix.slice(-length);
        const completionStart = completion.slice(0, length);

        if (prefixEnd === completionStart) {
            return completion.slice(length);
        }
    }

    return completion;
}


function removeSuffixOverlap(
    suffix: string,
    completion: string
): string {

    const maxLength = Math.min(
        suffix.length,
        completion.length
    );

    for (let length = maxLength; length > 0; length--) {

        const completionEnd = completion.slice(-length);
        const suffixStart = suffix.slice(0, length);

        if (completionEnd === suffixStart) {
            return completion.slice(
                0,
                completion.length - length
            );
        }
    }

    return completion;
}


function cleanCompletion(
    completion: string,
    prefix: string,
    suffix: string
): string {

    // Remove markdown code fences
    completion = completion
        .replace(/^```[a-zA-Z]*\n?/, '')
        .replace(/```$/, '');

    // Remove duplicated context
    completion = removePrefixOverlap(
        prefix,
        completion
    );

    completion = removeSuffixOverlap(
        suffix,
        completion
    );

    return completion.trim();
}


// ─────────────────────────────────────────────
// Context
// ─────────────────────────────────────────────

function getContext(
    document: vscode.TextDocument,
    position: vscode.Position
) {

    const currentLine = position.line;

    const startLine = Math.max(
        0,
        currentLine - CONTEXT_LINES_BEFORE
    );

    const endLine = Math.min(
        document.lineCount - 1,
        currentLine + CONTEXT_LINES_AFTER
    );

    const prefix = document.getText(
        new vscode.Range(
            new vscode.Position(startLine, 0),
            position
        )
    );

    const suffix = document.getText(
        new vscode.Range(
            position,
            document.lineAt(endLine).range.end
        )
    );

    return {
        prefix,
        suffix
    };
}


// ─────────────────────────────────────────────
// Prompt
// ─────────────────────────────────────────────

function buildPrompt(
    prefix: string,
    suffix: string
): string {

    return `
You are an inline code completion engine.

Your response will be inserted DIRECTLY at the cursor.

The PREFIX is code that already exists before the cursor.
The SUFFIX is code that already exists after the cursor.

Generate ONLY the missing code that belongs between them.

RULES:
- Output ONLY code.
- No explanation.
- No markdown.
- No code fences.
- Do not repeat the PREFIX.
- Do not repeat the SUFFIX.
- Continue the existing code naturally.
- Keep the completion short.
- Make the completion syntactically correct.

PREFIX:
${prefix}

<CURSOR>

SUFFIX:
${suffix}

OUTPUT ONLY THE MISSING CODE:
`.trim();
}


// ─────────────────────────────────────────────
// Ollama
// ─────────────────────────────────────────────

async function generateCompletion(
    prompt: string,
    model: string,
    signal: AbortSignal
): Promise<string> {

    const response = await fetch(
        OLLAMA_URL,
        {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                model,
                prompt,
                stream: false,

                options: {
                    temperature: 0,
                    num_predict: MAX_TOKENS
                }
            }),

            signal
        }
    );

    if (!response.ok) {

        throw new Error(
            `Ollama returned HTTP ${response.status}`
        );
    }

    const data = await response.json() as {
        response?: string;
    };

    return data.response ?? '';
}


// ─────────────────────────────────────────────
// Debounce
// ─────────────────────────────────────────────

function waitForTypingToStop(): Promise<void> {

    return new Promise(resolve => {

        if (debounceTimer) {
            clearTimeout(debounceTimer);
        }

        debounceTimer = setTimeout(
            resolve,
            DEBOUNCE_MS
        );
    });
}


// ─────────────────────────────────────────────
// Extension
// ─────────────────────────────────────────────

export function activate(
    context: vscode.ExtensionContext
) {

    console.log(
        'Local AI Code Completion activated!'
    );

    const provider: vscode.InlineCompletionItemProvider = {

        async provideInlineCompletionItems(
            document,
            position,
            _context,
            token
        ) {

            // Cancel previous request
            currentController?.abort();

            // Wait until user stops typing
            await waitForTypingToStop();

            // Create controller for this request
            currentController =
                new AbortController();

            // Connect VS Code cancellation
            const cancellationDisposable =
                token.onCancellationRequested(() => {
                    currentController?.abort();
                });

            try {

                // Get current model from VS Code settings
                const config =
                    vscode.workspace.getConfiguration(
                        'localAI'
                    );

                const model =
                    config.get<string>('model')
                    || DEFAULT_MODEL;


                // Get editor context
                const {
                    prefix,
                    suffix
                } = getContext(
                    document,
                    position
                );


                // Build prompt
                const prompt =
                    buildPrompt(
                        prefix,
                        suffix
                    );


                console.log(
                    'Generating completion with:',
                    model
                );


                // Ask Ollama
                const rawCompletion =
                    await generateCompletion(
                        prompt,
                        model,
                        currentController.signal
                    );


                console.log(
                    'Model response:',
                    rawCompletion
                );


                // Clean response
                const completion =
                    cleanCompletion(
                        rawCompletion,
                        prefix,
                        suffix
                    );


                if (!completion) {
                    return { items: [] };
                }


                // Return ghost text
                return {
                    items: [
                        new vscode.InlineCompletionItem(
                            completion,
                            new vscode.Range(
                                position,
                                position
                            )
                        )
                    ]
                };

            } catch (error) {

                // Ignore cancellations
                if (
                    error instanceof Error &&
                    error.name === 'AbortError'
                ) {
                    return { items: [] };
                }

                console.error(
                    'Failed to generate completion:',
                    error
                );

                return { items: [] };

            } finally {

                cancellationDisposable.dispose();
            }
        }
    };


    const disposable =
        vscode.languages.registerInlineCompletionItemProvider(
            { pattern: '**' },
            provider
        );


    context.subscriptions.push(
        disposable
    );
}


export function deactivate() {

    currentController?.abort();

    if (debounceTimer) {
        clearTimeout(debounceTimer);
    }
}