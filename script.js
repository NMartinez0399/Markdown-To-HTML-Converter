document.addEventListener('DOMContentLoaded', () => {
    const textarea = document.getElementById("markdown-input");
    const htmlOutput = document.getElementById("html-output");
    const htmlPreview = document.getElementById("html-preview");

    // Safety check for elements
    if (!textarea || !htmlOutput || !htmlPreview) {
        console.error('Required elements not found');
        return;
    }

    // Helper to escape HTML to prevent XSS in the raw output view
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Extract images from markdown syntax: ![alt-text](image-source)
    function extractImages(text) {
        const imagePattern = /!\[([^\]]*)\]\(([^)]+)\)/g;
        const matches = [...text.matchAll(imagePattern)];
        
        if (matches.length === 0) return text;
        
        return text.replace(imagePattern, (match, alt, src) => {
            return `<img alt="${alt}" src="${src}">`;
        });
    }

    // Extract links from markdown syntax: [link text](URL)
    function extractLinks(text) {
        const linkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
        const matches = [...text.matchAll(linkPattern)];
        
        if (matches.length === 0) return text;
        
        return text.replace(linkPattern, (match, linkText, url) => {
            return `<a href="${url}">${linkText}</a>`;
        });
    }

    // Bold and italic text processor - handles nested styles
    function processStyle(text) {
        // Handle **text** (asterisks) - bold
        text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        // Handle __text__ (underscores) - bold
        text = text.replace(/__(.+?)__/g, '<strong>$1</strong>'); 
        // Handle *text* (asterisks) - italic
        text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
        // Handle _text_ (underscores) - italic
        text = text.replace(/_(.+?)_/g, '<em>$1</em>');
        return text;
    }

    // Check if line is ONLY bold markup (nothing else)
    function isOnlyBold(line) {
        const asteriskBoldPattern = /^\*\*.+\*\*$/;
        const underscoreBoldPattern = /^__.+__$/;
        const asteriskPattern = /^\*.+\*$/;
        const underscorePattern = /^_.+_$/;
        return asteriskBoldPattern.test(line.trim()) || underscoreBoldPattern.test(line.trim()) 
            || asteriskPattern.test(line.trim()) || underscorePattern.test(line.trim());
    }

    // Check if line contains only image(s)
    function isOnlyImages(line) {
        const imagePattern = /!\[([^\]]*)\]\(([^)]+)\)/g;
        const matches = [...line.matchAll(imagePattern)];
        const withoutImages = line.replace(imagePattern, '').trim();
        return withoutImages === '' && matches.length > 0;
    }

    // Check if line contains only link(s)
    function isOnlyLinks(line) {
        const linkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
        const matches = [...line.matchAll(linkPattern)];
        const withoutLinks = line.replace(linkPattern, '').trim();
        return withoutLinks === '' && matches.length > 0;
    }

    // Check if line contains only images and/or links
    function isOnlyMedia(line) {
        const imagePattern = /!\[([^\]]*)\]\(([^)]+)\)/g;
        const linkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
        const withoutImages = line.replace(imagePattern, '').trim();
        const withoutLinks = withoutImages.replace(linkPattern, '').trim();
        const matches = [...line.matchAll(imagePattern)].length + [...line.matchAll(linkPattern)].length;
        return withoutLinks === '' && matches > 0;
    }

    // Check if line is a blockquote (starts with > )
    function isBlockquote(line) {
        return line.trim().startsWith('> ');
    }

    // Extract blockquote content (remove > prefix)
    function extractBlockquoteContent(line) {
        const trimmed = line.trim();
        if (trimmed.startsWith('> ')) {
            return trimmed.substring(2);
        }
        return trimmed;
    }

    function processLine(line) {
        // First check for headers (they take priority)
        if (line.startsWith('### ')) {
            let content = line.substring(4);
            return `<h3>${processStyle(content)}</h3>`;
        } else if (line.startsWith('## ')) {
            let content = line.substring(3);
            return `<h2>${processStyle(content)}</h2>`;
        } else if (line.startsWith('# ')) {
            let content = line.substring(2);
            return `<h1>${processStyle(content)}</h1>`;
        } else if (line.trim() === '') {
            return '<br>';
        } else {
            // Check if line is a blockquote (must start with > )
            if (isBlockquote(line)) {
                const content = extractBlockquoteContent(line);
                
                // Process images, links, and styles within the quote content
                let processedContent = extractImages(content);
                processedContent = extractLinks(processedContent);
                processedContent = processStyle(processedContent);
                
                return `<blockquote>${processedContent}</blockquote>`;
            }
            
            // Process images first
            let processedLine = extractImages(line);
            
            // Then process links
            processedLine = extractLinks(processedLine);
            
            // Check if line contains only media (images/links)
            if (isOnlyMedia(line)) {
                return processStyle(processedLine);
            }
            
            // Check if line is ONLY bold - don't wrap in <p>
            if (isOnlyBold(line)) {
                return processStyle(line);
            } else {
                // Regular paragraph - apply style processing and wrap
                return `<p>${processStyle(processedLine)}</p>`;
            }
        }
    }

    function convertMarkdown() {
        try {
            const lines = textarea.value.split("\n");
            let resultHtml = "";

            for (const line of lines) {
                resultHtml += processLine(line);
            }

            // Update Raw Output (escaped)
            htmlOutput.textContent = resultHtml;
            
            // Update Preview (rendered)
            htmlPreview.innerHTML = resultHtml;
        } catch (error) {
            console.error('Error converting markdown:', error);
            htmlOutput.textContent = 'Error processing markdown';
            htmlPreview.innerHTML = '';
        }
    }

    // Event listeners
    textarea.addEventListener('input', convertMarkdown);
    
    // Initial conversion
    convertMarkdown();
});