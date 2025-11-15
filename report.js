// Sales Report Generation

let reportData = null;

// Initialize report functionality
function initReports() {
    const reportTypeRadios = document.querySelectorAll('input[name="reportType"]');
    const dateRangeGroup = document.getElementById('dateRangeGroup');
    const monthGroup = document.getElementById('monthGroup');
    const generateBtn = document.getElementById('generateReportBtn');
    const exportPdfBtn = document.getElementById('exportPdfBtn');
    const exportExcelBtn = document.getElementById('exportExcelBtn');

    // Toggle between date range and month
    reportTypeRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            if (radio.value === 'daterange') {
                dateRangeGroup.style.display = 'block';
                monthGroup.style.display = 'none';
            } else {
                dateRangeGroup.style.display = 'none';
                monthGroup.style.display = 'block';
            }
        });
    });

    // Generate report
    if (generateBtn) {
        generateBtn.addEventListener('click', async () => {
            const originalText = generateBtn.textContent;
            generateBtn.disabled = true;
            generateBtn.textContent = 'Generating...';
            try {
                await generateReport();
            } finally {
                generateBtn.disabled = false;
                generateBtn.textContent = originalText;
            }
        });
    }

    // Export PDF
    if (exportPdfBtn) {
        exportPdfBtn.addEventListener('click', () => {
            exportReportToPDF();
        });
    }

    // Export Excel
    if (exportExcelBtn) {
        exportExcelBtn.addEventListener('click', () => {
            exportReportToExcel();
        });
    }
}

// Generate report
async function generateReport() {
    try {
        const reportType = document.querySelector('input[name="reportType"]:checked').value;
        let startDate, endDate;

        if (reportType === 'daterange') {
            startDate = new Date(document.getElementById('startDate').value);
            endDate = new Date(document.getElementById('endDate').value);
            endDate.setHours(23, 59, 59, 999);
        } else {
            const monthInput = document.getElementById('reportMonth').value;
            const [year, month] = monthInput.split('-');
            startDate = new Date(year, month - 1, 1);
            endDate = new Date(year, month, 0);
            endDate.setHours(23, 59, 59, 999);
        }

        if (!startDate || !endDate || isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            alert('Please select valid dates');
            return;
        }

        const allInvoices = await getAll('invoices');
        const filteredInvoices = allInvoices.filter(invoice => {
            const invoiceDate = new Date(invoice.date);
            return invoiceDate >= startDate && invoiceDate <= endDate;
        });

        // Get customer details for each invoice
        const invoicesWithDetails = await Promise.all(
            filteredInvoices.map(async (invoice) => {
                const customer = await get('customers', invoice.customerId);
                return { ...invoice, customer };
            })
        );

        reportData = {
            invoices: invoicesWithDetails,
            startDate: startDate,
            endDate: endDate,
            reportType: reportType
        };

        displayReport(invoicesWithDetails, startDate, endDate);
        
        // Show export buttons
        document.getElementById('exportPdfBtn').style.display = 'inline-block';
        document.getElementById('exportExcelBtn').style.display = 'inline-block';
    } catch (error) {
        console.error('Error generating report:', error);
        alert('Error generating report');
    }
}

// Display report
function displayReport(invoices, startDate, endDate) {
    const resultsDiv = document.getElementById('reportResults');
    
    if (invoices.length === 0) {
        resultsDiv.innerHTML = '<p>No invoices found for the selected period</p>';
        return;
    }

    const totalAmount = invoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
    const totalPaid = invoices.filter(inv => inv.paymentStatus === 'paid').reduce((sum, inv) => sum + inv.grandTotal, 0);
    const totalUnpaid = invoices.filter(inv => inv.paymentStatus === 'unpaid').reduce((sum, inv) => sum + inv.grandTotal, 0);

    resultsDiv.innerHTML = `
        <div class="report-summary">
            <h3>Report Summary</h3>
            <p><strong>Period:</strong> ${formatDate(startDate)} to ${formatDate(endDate)}</p>
            <p><strong>Total Invoices:</strong> ${invoices.length}</p>
            <p><strong>Total Amount:</strong> ${formatCurrency(totalAmount)}</p>
            <p><strong>Total Paid:</strong> ${formatCurrency(totalPaid)}</p>
            <p><strong>Total Unpaid:</strong> ${formatCurrency(totalUnpaid)}</p>
        </div>
        <table>
            <thead>
                <tr>
                    <th>Invoice No</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Amount</th>
                    <th>Payment Status</th>
                </tr>
            </thead>
            <tbody>
                ${invoices.map(invoice => `
                    <tr>
                        <td>${invoice.invoiceNo}</td>
                        <td>${formatDate(invoice.date)}</td>
                        <td>${invoice.customer ? invoice.customer.fullName : 'Unknown'}</td>
                        <td>${invoice.items.length}</td>
                        <td>${formatCurrency(invoice.grandTotal)}</td>
                        <td><span class="status-badge status-${invoice.paymentStatus}">${invoice.paymentStatus}</span></td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Export report to PDF
async function exportReportToPDF() {
    if (!reportData || !reportData.invoices || reportData.invoices.length === 0) {
        alert('Please generate a report first');
        return;
    }

    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('p', 'mm', 'a4');
        const settings = await get('settings', 1);

        let yPos = 20;

        // Header with gradient effect
        doc.setFillColor(102, 126, 234);
        doc.rect(0, 0, 210, 40, 'F');
        
        // Add logo if available
        if (settings && settings.logo) {
            try {
                doc.addImage(settings.logo, 'PNG', 15, 10, 30, 20);
            } catch (e) {
                console.error('Error adding logo:', e);
            }
        }

        // Title
        const shopName = settings ? settings.shopName : 'Printing Shop';
        doc.setFontSize(22);
        doc.setTextColor(255, 255, 255);
        doc.setFont(undefined, 'bold');
        doc.text('SALES REPORT', 195, 20, { align: 'right' });
        doc.setFontSize(16);
        doc.text(shopName, 195, 28, { align: 'right' });
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        if (settings && settings.shopContact) {
            doc.text(settings.shopContact.substring(0, 50), 195, 35, { align: 'right' });
        }

        yPos = 50;

        // Report period box
        doc.setFillColor(240, 248, 255);
        doc.roundedRect(15, yPos, 180, 12, 3, 3, 'F');
        doc.setFontSize(11);
        doc.setTextColor(102, 126, 234);
        doc.setFont(undefined, 'bold');
        doc.text('REPORT PERIOD', 20, yPos + 5);
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, 'normal');
        doc.text(`${formatDate(reportData.startDate)} to ${formatDate(reportData.endDate)}`, 20, yPos + 9);
        yPos += 18;

        // Summary section
        const totalAmount = reportData.invoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
        const totalPaid = reportData.invoices.filter(inv => inv.paymentStatus === 'paid').reduce((sum, inv) => sum + inv.grandTotal, 0);
        const totalUnpaid = reportData.invoices.filter(inv => inv.paymentStatus === 'unpaid').reduce((sum, inv) => sum + inv.grandTotal, 0);

        doc.setFillColor(245, 247, 250);
        doc.roundedRect(15, yPos, 180, 30, 3, 3, 'F');
        doc.setFontSize(12);
        doc.setTextColor(102, 126, 234);
        doc.setFont(undefined, 'bold');
        doc.text('SUMMARY', 20, yPos + 6);
        
        yPos += 10;
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, 'normal');
        doc.text(`Total Invoices:`, 20, yPos);
        doc.setFont(undefined, 'bold');
        doc.text(`${reportData.invoices.length}`, 80, yPos);
        yPos += 6;
        
        doc.setFont(undefined, 'normal');
        doc.text(`Total Amount:`, 20, yPos);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(59, 130, 246);
        doc.text(formatCurrency(totalAmount), 80, yPos);
        yPos += 6;
        
        doc.setFont(undefined, 'normal');
        doc.setTextColor(0, 0, 0);
        doc.text(`Total Paid:`, 20, yPos);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(16, 185, 129);
        doc.text(formatCurrency(totalPaid), 80, yPos);
        yPos += 6;
        
        doc.setFont(undefined, 'normal');
        doc.setTextColor(0, 0, 0);
        doc.text(`Total Unpaid:`, 20, yPos);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(239, 68, 68);
        doc.text(formatCurrency(totalUnpaid), 80, yPos);
        yPos += 15;

        // Table header
        doc.setFillColor(102, 126, 234);
        doc.roundedRect(15, yPos, 180, 10, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(9);
        doc.setFont(undefined, 'bold');
        doc.text('Invoice No', 17, yPos + 7);
        doc.text('Date', 50, yPos + 7);
        doc.text('Customer', 75, yPos + 7);
        doc.text('Items', 130, yPos + 7);
        doc.text('Amount', 150, yPos + 7);
        doc.text('Status', 175, yPos + 7);
        yPos += 12;

        // Table rows
        let rowIndex = 0;
        reportData.invoices.forEach(invoice => {
            if (yPos > 270) {
                doc.addPage();
                // Redraw header on new page
                doc.setFillColor(102, 126, 234);
                doc.roundedRect(15, 20, 180, 10, 2, 2, 'F');
                doc.setTextColor(255, 255, 255);
                doc.setFontSize(9);
                doc.setFont(undefined, 'bold');
                doc.text('Invoice No', 17, 27);
                doc.text('Date', 50, 27);
                doc.text('Customer', 75, 27);
                doc.text('Items', 130, 27);
                doc.text('Amount', 150, 27);
                doc.text('Status', 175, 27);
                yPos = 32;
                rowIndex = 0;
            }
            
            // Alternate row colors
            if (rowIndex % 2 === 0) {
                doc.setFillColor(250, 250, 250);
                doc.roundedRect(15, yPos - 3, 180, 6, 1, 1, 'F');
            }
            
            doc.setFontSize(9);
            doc.setFont(undefined, 'normal');
            doc.setTextColor(0, 0, 0);
            doc.text(invoice.invoiceNo, 17, yPos + 3);
            doc.text(formatDate(invoice.date).substring(0, 10), 50, yPos + 3);
            doc.text((invoice.customer ? invoice.customer.fullName : 'Unknown').substring(0, 20), 75, yPos + 3);
            doc.text(invoice.items.length.toString(), 130, yPos + 3);
            doc.setFont(undefined, 'bold');
            doc.text(formatCurrency(invoice.grandTotal), 150, yPos + 3);
            doc.setFont(undefined, 'normal');
            doc.setTextColor(invoice.paymentStatus === 'paid' ? 16 : 239, invoice.paymentStatus === 'paid' ? 185 : 68, invoice.paymentStatus === 'paid' ? 129 : 68);
            doc.text(invoice.paymentStatus === 'paid' ? 'PAID' : 'UNPAID', 175, yPos + 3);
            yPos += 7;
            rowIndex++;
        });
        
        // Footer
        yPos += 10;
        doc.setFillColor(102, 126, 234);
        doc.rect(0, 280, 210, 17, 'F');
        doc.setFontSize(9);
        doc.setTextColor(255, 255, 255);
        doc.text('Generated on ' + new Date().toLocaleString(), 105, 290, { align: 'center' });
        doc.text('Thank you for using POS Printing Shop System', 105, 295, { align: 'center' });

        // Save PDF
        const fileName = `SalesReport_${formatDateInput(reportData.startDate)}_${formatDateInput(reportData.endDate)}.pdf`;
        doc.save(fileName);
    } catch (error) {
        console.error('Error exporting report to PDF:', error);
        alert('Error generating PDF');
    }
}

// Export report to Excel
async function exportReportToExcel() {
    if (!reportData || !reportData.invoices || reportData.invoices.length === 0) {
        alert('Please generate a report first');
        return;
    }

    try {
        const wb = XLSX.utils.book_new();
        const settings = await get('settings', 1);
        const shopName = settings ? settings.shopName : 'Printing Shop';

        // Summary sheet
        const totalAmount = reportData.invoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
        const totalPaid = reportData.invoices.filter(inv => inv.paymentStatus === 'paid').reduce((sum, inv) => sum + inv.grandTotal, 0);
        const totalUnpaid = reportData.invoices.filter(inv => inv.paymentStatus === 'unpaid').reduce((sum, inv) => sum + inv.grandTotal, 0);

        const summaryData = [
            ['Sales Report'],
            [shopName],
            [''],
            ['Period:', `${formatDate(reportData.startDate)} to ${formatDate(reportData.endDate)}`],
            [''],
            ['Total Invoices:', reportData.invoices.length],
            ['Total Amount:', totalAmount],
            ['Total Paid:', totalPaid],
            ['Total Unpaid:', totalUnpaid]
        ];

        const summaryWS = XLSX.utils.aoa_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(wb, summaryWS, 'Summary');

        // Invoices sheet
        const invoiceData = [
            ['Invoice No', 'Date', 'Customer', 'NIC', 'Items', 'Subtotal', 'Discount', 'Grand Total', 'Payment Method', 'Payment Status', 'Amount Paid', 'Due Amount']
        ];

        reportData.invoices.forEach(invoice => {
            invoiceData.push([
                invoice.invoiceNo,
                formatDate(invoice.date),
                invoice.customer ? invoice.customer.fullName : 'Unknown',
                invoice.customer ? invoice.customer.nationalId : 'N/A',
                invoice.items.length,
                invoice.subtotal,
                invoice.discount,
                invoice.grandTotal,
                invoice.paymentMethod || 'N/A',
                invoice.paymentStatus,
                invoice.amountPaid,
                invoice.dueAmount
            ]);
        });

        const invoiceWS = XLSX.utils.aoa_to_sheet(invoiceData);
        XLSX.utils.book_append_sheet(wb, invoiceWS, 'Invoices');

        // Save file
        const fileName = `SalesReport_${formatDateInput(reportData.startDate)}_${formatDateInput(reportData.endDate)}.xlsx`;
        XLSX.writeFile(wb, fileName);
    } catch (error) {
        console.error('Error exporting report to Excel:', error);
        alert('Error generating Excel file');
    }
}

// Initialize on page load
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
        if (window.location.pathname.includes('admin.html')) {
            initReports();
        }
    });
}

