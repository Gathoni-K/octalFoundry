import { AIProviderError } from "../../middleware/errorHandler.js";

// TODO: implement fallback provider chain

/**
 * Executes a function with exponential backoff retry logic.
 * Retries on 429 and 50x errors, and honors Retry-After headers if present.
 */
export async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await fn();
        } catch (err: any) {
            // Check if error is rate limited (429) or server error (50x)
            const isRateLimit = err.statusCode === 429 || (err.message && (err.message.includes("429") || err.message.toLowerCase().includes("rate limit")));
            const isServerError = err.statusCode >= 500 && err.statusCode < 600;

            if ((!isRateLimit && !isServerError) || attempt === maxAttempts) {
                throw err;
            }

            // Honor Retry-After header if available
            let delayMs = 0;
            const retryAfter = err.responseHeaders?.get("retry-after") || err.headers?.["retry-after"];
            if (retryAfter) {
                const retryAfterVal = parseInt(retryAfter, 10);
                if (!isNaN(retryAfterVal)) {
                    delayMs = retryAfterVal * 1000;
                } else {
                    const date = new Date(retryAfter);
                    if (!isNaN(date.getTime())) {
                        delayMs = Math.max(0, date.getTime() - Date.now());
                    }
                }
            }

            // Fallback to exponential backoff with jitter
            if (delayMs <= 0) {
                delayMs = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 500, 30000);
            }

            console.warn(`AI request failed (attempt ${attempt}/${maxAttempts}). Retrying in ${delayMs}ms. Error: ${err.message}`);
            await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
    }
    
    throw new AIProviderError("AI request failed after maximum retries");
}
