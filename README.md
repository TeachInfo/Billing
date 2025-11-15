# POS Printing Shop System

A complete Point of Sale (POS) system for a printing shop with role-based access control, customer management, job tracking, invoice generation, and sales reporting.

## Features

### Authentication
- Single login page for all users
- Role-based routing to appropriate dashboards
- Default admin account: `admin` / `admin123`

### Admin Dashboard
- **Create Laborers**: Add new laborers with full name, national ID, username, and password
- **Create Special Customers**: Register customers eligible for credit with full details
- **Upload Logo**: Upload shop logo that appears on all invoices and reports
- **Sales Reports**: Generate reports by date range or month with PDF/Excel export

### Laborer Dashboard
- **Customer Search**: Find registered customers by name or ID
- **Register New Customers**: On-the-spot customer registration
- **Create Jobs**: Add jobs with multiple service items (name, quantity, unit price)
- **Job Management**: View own jobs and send to biller when ready

### Biller Dashboard
- **Job Queue**: View jobs ready for billing
- **Generate Invoices**: Create invoices with discount options
- **Invoice Preview**: Review invoice before sending to cashier
- **Send to Cashier**: Update job status and create invoice

### Cashier Dashboard
- **Invoice Queue**: View invoices awaiting payment
- **Process Payments**: Accept Cash or Bank Transfer payments
- **View Invoices**: View full invoice details with print/export options
- **Notifications**: Send SMS and WhatsApp notifications to customers

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Database**: IndexedDB (client-side database)
- **Libraries**:
  - jsPDF: PDF generation for invoices and reports
  - SheetJS (xlsx): Excel export for reports

## File Structure

```
POS/
├── index.html              # Login page
├── admin.html              # Admin dashboard
├── cashier.html            # Cashier dashboard
├── biller.html             # Biller dashboard
├── laborer.html            # Laborer dashboard
├── css/
│   └── style.css           # Main stylesheet
├── js/
│   ├── auth.js             # Authentication system
│   ├── database.js         # IndexedDB operations
│   ├── admin.js            # Admin functions
│   ├── cashier.js          # Cashier functions
│   ├── biller.js           # Biller functions
│   ├── laborer.js          # Laborer functions
│   ├── invoice.js          # Invoice generation
│   ├── report.js           # Sales report generation
│   ├── sms.js              # SMS API integration
│   ├── whatsapp.js         # WhatsApp integration
│   └── utils.js            # Utility functions
└── README.md               # This file
```

## Database Schema

### Users Store
- id, username, password, role, fullName, nationalId, createdAt

### Customers Store
- id, fullName, nationalId, address, whatsapp, isSpecial, createdAt

### Jobs Store
- id, customerId, laborerId, status, items[], createdAt, updatedAt
- Status: `pending` → `billing` → `billed` → `paid`

### Invoices Store
- id, invoiceNo, jobId, customerId, billerId, date, items[], subtotal, discount, grandTotal, paymentMethod, paymentStatus, amountPaid, dueAmount, createdAt

### Payments Store
- id, invoiceId, amount, method, date, cashierId

### Settings Store
- id, shopName, shopContact, logo (base64), terms

## Usage

1. **Initial Setup**: Open `index.html` in a web browser
2. **Login**: Use default admin credentials or create new users
3. **Admin Tasks**:
   - Create laborers and special customers
   - Upload shop logo
   - Generate sales reports
4. **Workflow**:
   - Laborer creates job → sends to biller
   - Biller generates invoice → sends to cashier
   - Cashier processes payment → sends notifications

## Sample Data

The system automatically creates 4 sample laborers on first run:
1. Dharwas Mohideen Mohamed Ihshan - username: `ihshan`, password: `ihshan111`
2. John Smith - username: `laborer2`, password: `laborer222`
3. Jane Doe - username: `laborer3`, password: `laborer333`
4. Mike Johnson - username: `laborer4`, password: `laborer444`

## SMS Integration

The system uses the SMS Lenz API for sending SMS notifications. The API credentials are configured in `js/sms.js`.

## WhatsApp Integration

WhatsApp notifications open WhatsApp Web with a pre-filled message. The system formats phone numbers to Sri Lanka format (94XXXXXXXXX).

## Invoice Structure

Invoices include:
- Shop logo and contact details
- Invoice number and date
- Biller name
- Customer information (name, NIC, address, WhatsApp)
- Itemized service list with quantities and prices
- Subtotal, discount, and grand total
- Payment method and status
- Amount paid and due amount
- Thank you message and terms

## Browser Compatibility

- Modern browsers with IndexedDB support (Chrome, Firefox, Edge, Safari)
- Requires JavaScript enabled
- No server-side dependencies

## Notes

- All data is stored locally in the browser using IndexedDB
- Data persists across browser sessions
- For production use, consider implementing server-side storage and authentication
- Passwords are stored in plain text (for demo purposes only)

