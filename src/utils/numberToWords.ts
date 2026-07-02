
const ones = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const numToWords = (n: number): string => {
    if (n === 0) return ''; 
    
    let str = '';
    
    if (n < 20) {
        str = ones[n];
    } else if (n < 100) {
        str = tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : ' ');
    } else if (n < 1000) {
        str = ones[Math.floor(n / 100)] + 'Hundred ' + (n % 100 ? 'and ' + numToWords(n % 100) : '');
    } else if (n < 100000) {
        str = numToWords(Math.floor(n / 1000)) + 'Thousand ' + (n % 1000 ? numToWords(n % 1000) : '');
    } else if (n < 10000000) {
        str = numToWords(Math.floor(n / 100000)) + 'Lakh ' + (n % 100000 ? numToWords(n % 100000) : '');
    } else {
        str = numToWords(Math.floor(n / 10000000)) + 'Crore ' + (n % 10000000 ? numToWords(n % 10000000) : '');
    }
    
    return str;
};

export const convertAmountToWords = (amount: number): string => {
    if (amount === 0) return 'Zero Only';
    
    const [rupees, paise] = amount.toFixed(2).split('.').map(Number);
    
    let words = numToWords(rupees);
    
    // Clean up spaces
    words = words.trim();
    
    if (words) words += ' Only';
    
    // Add Paise if needed - usually for invoices "Only" is at the end. 
    // Format: "Five Hundred Rupees and Fifty Paise Only"
    // My previous "Only" addition was a bit premature if adding paise.
    
    let finalWords = '';
    
    if (rupees > 0) {
        finalWords += numToWords(rupees).trim(); 
    }
    
    if (paise > 0) {
        if (rupees > 0) finalWords += ' and ';
        finalWords += numToWords(paise).trim() + ' Paise';
    }
    
    if (finalWords === '') finalWords = 'Zero';
    
    return finalWords + ' Only';
};
