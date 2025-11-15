// SMS API Integration

// Send SMS notification
async function sendSMSNotification(phoneNumber, message) {
    const url = "https://smslenz.lk/api/send-sms";
    
    const payload = {
        "user_id": "146",
        "api_key": "a9b8a313-6d1c-4801-808d-8954748e4a95",
        "sender_id": "TeachInfo",
        "contact": phoneNumber,
        "message": message
    };

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (result.status === "success") {
            return { success: true, message: "SMS sent successfully!" };
        } else {
            return { success: false, message: result.message || "Failed to send SMS" };
        }
    } catch (error) {
        console.error('SMS error:', error);
        return { success: false, message: "Error: " + error.toString() };
    }
}

