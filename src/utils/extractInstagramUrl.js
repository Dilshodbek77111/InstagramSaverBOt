function extractInstagramUrl(text) {
    try {
        
        const instagramRegex = /(https?:\/\/)?(www\.)?instagram\.com\/(p|reel|reels|tv)\/[a-zA-Z0-9_.-]+\/?/;
        
       
        const match = text.match(instagramRegex);
        
        if (!match) {
            return null;
        }
        
        let url = match[0];
        
        
        if (!url.startsWith('http')) {
            url = 'https://' + url;
        }
        
        
        if (url.endsWith('/')) {
            url = url.slice(0, -1);
        }
        
        return url;
    } catch (error) {
        console.error('extractInstagramUrl xatosi:', error);
        return null;
    }
}

module.exports = extractInstagramUrl;