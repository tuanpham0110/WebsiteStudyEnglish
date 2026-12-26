/** Break text into lines of at most `max` characters, on spaces (longer words are cut). */
export function wrapText(text: string, max: number): string[] {
    const lines: string[] = [];
    for (let word of text.trim().split(/\s+/).filter(Boolean)) {
        while (word.length > max) {
            lines.push(word.slice(0, max));
            word = word.slice(max);
        }
        const last = lines.at(-1);
        if (last !== undefined && last.length + 1 + word.length <= max) lines[lines.length - 1] = `${last} ${word}`;
        else if (word) lines.push(word);
    }
    return lines;
}

/** Render an <svg> on the page to a PNG, `scale` pixels per SVG unit. Everything stays in the browser. */
export async function svgToPng(svg: SVGSVGElement, scale = 2): Promise<Blob> {
    const { width, height } = svg.viewBox.baseVal;
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.setAttribute('width', String(width * scale));
    copy.setAttribute('height', String(height * scale));
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml;charset=utf-8' }));
    try {
        const image = new Image();
        await new Promise<void>((resolve, reject) => {
            image.onload = () => resolve();
            image.onerror = () => reject(new Error('Trình duyệt không vẽ được thiệp.'));
            image.src = url;
        });
        const canvas = document.createElement('canvas');
        canvas.width = width * scale;
        canvas.height = height * scale;
        canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
        return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Trình duyệt không xuất được ảnh.'))), 'image/png'));
    } finally {
        URL.revokeObjectURL(url);
    }
}
