export function chunkText(text: string, chunkSize: number = 2000, overlapSize: number = 200): string[] {
    const cleanedText = text.replace(/\s+/g, " ").trim();
    if (!cleanedText) return [];

    const chunks: string[] = [];
    let currentIndex = 0;

    while (currentIndex < cleanedText.length) {
        let end = Math.min(currentIndex + chunkSize, cleanedText.length);
        
        if (end < cleanedText.length) {
            const nextSpace = cleanedText.indexOf(" ", end);
            const prevSpace = cleanedText.lastIndexOf(" ", end);

            if (prevSpace > currentIndex + (chunkSize / 2)) {
                end = prevSpace;
            } else if (nextSpace !== -1 && nextSpace < end + 50) {
                end = nextSpace;
            }
        }

        chunks.push(cleanedText.substring(currentIndex, end).trim());
        currentIndex = end - overlapSize;

        if (currentIndex >= cleanedText.length || end === cleanedText.length) {
            break;
        }
        
        if (currentIndex < 0) {
            currentIndex = 0;
            if (end === cleanedText.length) break;
        }
    }

    return chunks;
}
