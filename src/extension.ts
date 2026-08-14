import * as vscode from 'vscode';

const OLLAMA_URL = 'http://localhost:11434/api/generate';
const MODEL = 'qwen2.5-coder:3b';

export function activate(context: vscode.ExtensionContext) {
    let debounceTimer: NodeJS.Timeout | undefined;
    let currentController: AbortController | undefined;

    const DEBOUNCE_MS = 200;

    console.log('Local AI Code Completion activated!');

    const provider: vscode.InlineCompletionItemProvider = {

        async provideInlineCompletionItems(
            document,
            position,
            context,
            token 
        ) {
// Cancel previous request
currentController?.abort();

// Clear previous debounce timer
if (debounceTimer) {
    clearTimeout(debounceTimer);
}

// Wait for user to stop typing
await new Promise<void>((resolve) => {
    debounceTimer = setTimeout(resolve, DEBOUNCE_MS);
});

// Create controller for this request
currentController = new AbortController();

// Cancel if VS Code cancels this completion
token.onCancellationRequested(() => {
    currentController?.abort();
});

const currentLine = position.line;

const startPoint = Math.max(0, currentLine - 10);
const endPoint = Math.min(
    document.lineCount - 1,
    currentLine + 5
);

// Get code before the cursor
const prefix = document.getText(
    new vscode.Range(
        new vscode.Position(startPoint, 0),
        position
    )
);

// Get code after the cursor
const suffix = document.getText(
    new vscode.Range(
        position,
        document.lineAt(endPoint).range.end
    )
);

console.log('Prefix:', prefix);
console.log('Suffix:', suffix);

const prompt = `
You are an inline code completion engine.

Your response will be inserted DIRECTLY at the cursor.

IMPORTANT:
The PREFIX is code that already exists before the cursor.
The SUFFIX is code that already exists after the cursor.

Generate ONLY the missing code that belongs between the PREFIX and SUFFIX.

RULES:
- Output ONLY code.
- No explanation.
- No markdown.
- No code fences.
- Do not repeat the PREFIX.
- Do not repeat the SUFFIX.
- Continue incomplete identifiers, function calls, strings, expressions, or statements.
- Keep the completion short.
- Make the completion syntactically correct.

PREFIX:
${prefix}

<CURSOR>

SUFFIX:
${suffix}

OUTPUT ONLY THE CODE THAT SHOULD BE INSERTED AT <CURSOR>:
`;

            try {

                const response = await fetch(OLLAMA_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        model: MODEL,
                        prompt: prompt,
                        stream: false,
                        options: {
                            temperature: 0,
                            num_predict: 20
                        }
                    }),
                    signal: currentController.signal
                });

                if (!response.ok) {
                    console.error(
                        'Ollama error:',
                        response.status
                    );
                    return { items: [] };
                }

                const data = await response.json() as { response: string };

let completion = data.response;

                console.log('Model response:', completion);

                // Remove markdown fences
                completion = completion
                    .replace(/^```[a-zA-Z]*\n?/, '')
                    .replace(/```$/, '')
                    .trim();

                if (!completion) {
                    return { items: [] };
                }

                return {
                    items: [
                        new vscode.InlineCompletionItem(
                            completion,
                            new vscode.Range(position, position)
                        )
                    ]
                };

            } catch (error) {

                console.error(
                    'Failed to connect to Ollama:',
                    error
                );

                return { items: [] };
            }
        }
    };

    const disposable =
        vscode.languages.registerInlineCompletionItemProvider(
            { pattern: '**' },
            provider
        );

    context.subscriptions.push(disposable);
}

export function deactivate() {}