function isValidUrl(string) {
    try {
        const url = new URL(string);
        
        
        if (!['http:', 'https:'].includes(url.protocol)) {
            return false;
        }
        
       
        if (!url.hostname || url.hostname.length < 3) {
            return false;
        }
        
        return true;
    } catch (error) {
        return false;
    }
}

module.exports = isValidUrl;