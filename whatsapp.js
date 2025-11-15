// WhatsApp Integration

// Send WhatsApp notification
function sendWhatsAppNotification(phoneNumber, message) {
    // Remove any non-digit characters and ensure proper format
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    
    // Format: 94777316688 (Sri Lanka format without +)
    // If starts with 0, replace with 94
    let formattedPhone = cleanPhone;
    if (formattedPhone.startsWith('0')) {
        formattedPhone = '94' + formattedPhone.substring(1);
    } else if (!formattedPhone.startsWith('94')) {
        formattedPhone = '94' + formattedPhone;
    }

    // Encode message for URL
    const encodedMessage = encodeURIComponent(message);
    
    // Create WhatsApp Web link
    const whatsappUrl = `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
    
    // Open in new window/tab
    window.open(whatsappUrl, '_blank');
    
    return { success: true, message: "WhatsApp window opened" };
}

