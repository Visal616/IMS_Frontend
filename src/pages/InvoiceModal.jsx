import React, { useRef, useState, useMemo } from 'react';
import { Modal, Button, Table, Row, Col, Spinner } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { 
    FaPrint, FaFileExcel, FaFilePdf, FaTimes, 
    FaMapMarkerAlt, FaPhoneAlt, FaEnvelope, FaInfoCircle, FaFileInvoiceDollar 
} from 'react-icons/fa';
import { useReactToPrint } from 'react-to-print';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

const InvoiceModal = ({ show, onHide, sale }) => {
    const { t } = useTranslation();
    const componentRef = useRef();
    const [isGenerating, setIsGenerating] = useState(false);

    // --- CONFIGURATION ---
    const PRIMARY_COLOR = "#66cc66"; 
    const BORDER_COLOR = "#000000";
    const ITEMS_PER_PAGE = 5;

    // --- DATA PAGINATION ---
    const pages = useMemo(() => {
        if (!sale || !sale.orderDetails) return [];
        const items = sale.orderDetails;
        const chunks = [];
        for (let i = 0; i < items.length; i += ITEMS_PER_PAGE) {
            chunks.push(items.slice(i, i + ITEMS_PER_PAGE));
        }
        return chunks.length ? chunks : [[]]; 
    }, [sale]);

    const handlePrint = useReactToPrint({
        content: () => componentRef.current,
        documentTitle: `Invoice-${sale?.orderId || 'Unknown'}`,
    });

    if (!show || !sale) return null;

    // --- 1. COMPANY & BRANCH INFO (MAPPED TO ENTITIES) ---
    const branch = sale.branch || (sale.invoice && sale.invoice.branch) || {};
    const company = branch.company || {};
    
    const companyNameEN = company.companyName || "CAMBODIA CONSTRUCTION CO., LTD";
    const companyNameKH = company.companyNameKhmer || "ក្រុមហ៊ុន សំណង់កម្ពុជា ខូអិលធីឌី"; 
    const companyTIN = company.tin || "K000-123456789"; 
    const companyEmail = company.email || "info@cambodiaconstruction.com";
    const companyPhone = branch.contactNumber || company.contactNumber || "012 000 000 / 015 000 000";
    const displayAddress = company.address || branch.location || "Phnom Penh, Cambodia";

    // --- 2. CUSTOMER INFO ---
    const customer = sale.customer || {};
    const customerName = customer.customerName || t('invoice.general_customer', 'អតិថិជនទូទៅ / General Customer');
    const customerPhone = customer.phone || 'N/A';
    const customerAddress = customer.address || 'N/A';
    const customerTIN = customer.tin || 'N/A';
    const customerEmail = customer.email || 'N/A';

    // --- 3. SALES & INVOICE INFO ---
    const invoice = sale.invoice || {};
    const invoicePayments = invoice.payments || [];
    const orderId = sale.orderId?.substring(0, 8).toUpperCase() || 'N/A';
    const orderDate = sale.orderDate ? new Date(sale.orderDate).toLocaleDateString('en-GB') : 'N/A';
    const orderTime = sale.orderDate ? new Date(sale.orderDate).toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'}) : '';
    const dueDate = invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-GB') : 'N/A';
    const salesperson = sale.createdBy || 'Admin';

    // --- 4. FINANCIAL CALCULATIONS ---
    let calculatedAmountPaid = 0;
    if (invoicePayments && invoicePayments.length > 0) {
        calculatedAmountPaid = invoicePayments.reduce((sum, payment) => {
            const val = parseFloat(payment.amountPaid || payment.amount_paid || 0);
            return sum + (isNaN(val) ? 0 : val);
        }, 0);
    } else {
        const fallbackVal = parseFloat(sale.amountPaid || sale.amount_paid || 0);
        calculatedAmountPaid = isNaN(fallbackVal) ? 0 : fallbackVal;
    }

    const amountPaid = calculatedAmountPaid;
    const grandTotal = parseFloat(sale.totalAmount || sale.totalCost) || 0;
    const discountAmount = parseFloat(sale.discountAmount) || 0;
    const taxAmount = parseFloat(invoice.taxAmount) || 0; 
    
    const subTotal = grandTotal - taxAmount + discountAmount; 
    const balanceDue = grandTotal - amountPaid;
    const change = amountPaid - grandTotal;
    const isFullyPaid = balanceDue <= 0.01; 

    // --- EXCEL EXPORT ---
    const handleExportExcel = async () => {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Invoice');

        worksheet.mergeCells('A1:H1');
        worksheet.getCell('A1').value = companyNameEN;
        worksheet.getCell('A1').font = { bold: true, size: 16 };
        worksheet.getCell('A1').alignment = { horizontal: 'center' };

        worksheet.addRow([]); 
        worksheet.addRow([t('invoice.inv_no', 'Invoice No:'), `#${orderId}`, '', '', t('invoice.customer_name_short', 'Customer:'), customerName]);
        worksheet.addRow([t('invoice.date_short', 'Date:'), orderDate, '', '', t('invoice.phone_short', 'Phone:'), customerPhone]);
        worksheet.addRow([t('invoice.sale_person', 'Salesperson:'), salesperson, '', '', t('invoice.tin_short', 'TIN:'), customerTIN]);
        worksheet.addRow([]); 

        const headerRow = worksheet.addRow([
            t('invoice.col_no_excel', 'No'), 
            t('invoice.col_desc_excel', 'Product Name'), 
            t('invoice.col_unit_excel', 'Unit'), 
            t('invoice.col_qty_excel', 'Qty'), 
            t('invoice.col_uprice_excel', 'Unit Price'), 
            t('invoice.col_discount_excel', 'Discount'), 
            t('invoice.col_vat_excel', 'VAT'), 
            t('invoice.col_total_excel', 'Total Price')
        ]);
        
        headerRow.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF003366' } };
            cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
        });

        sale.orderDetails?.forEach((item, index) => {
            worksheet.addRow([
                index + 1, item.product?.productName, item.product?.baseUnit || '-', item.quantity, 
                item.priceAtSale, item.discount || 0, item.taxAmount || 0, item.subtotal
            ]);
        });

        worksheet.addRow([]); 
        worksheet.addRow(['', '', '', '', '', '', t('invoice.subtotal_excel', 'Subtotal:'), subTotal.toFixed(2)]);
        worksheet.addRow(['', '', '', '', '', '', t('invoice.discount_excel', 'Discount:'), `-${discountAmount.toFixed(2)}`]);
        worksheet.addRow(['', '', '', '', '', '', t('invoice.vat_excel', 'VAT:'), taxAmount.toFixed(2)]);
        worksheet.addRow(['', '', '', '', '', '', t('invoice.grand_total_excel', 'GRAND TOTAL:'), grandTotal.toFixed(2)]);
        worksheet.addRow(['', '', '', '', '', '', t('invoice.paid_excel', 'Paid:'), amountPaid.toFixed(2)]);
        worksheet.addRow(['', '', '', '', '', '', t('invoice.balance_excel', 'Balance Due:'), balanceDue > 0 ? balanceDue.toFixed(2) : '0.00']);

        const buffer = await workbook.xlsx.writeBuffer();
        saveAs(new Blob([buffer]), `Invoice_${orderId}.xlsx`);
    };

    // --- PDF EXPORT ---
    const handleDownloadPDF = async () => {
        const element = componentRef.current;
        if (!element) return;
        setIsGenerating(true);
        try {
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const pageElements = element.querySelectorAll('.invoice-page');
            
            for (let i = 0; i < pageElements.length; i++) {
                const canvas = await html2canvas(pageElements[i], { scale: 2, useCORS: true, logging: false });
                const imgData = canvas.toDataURL('image/png');
                if (i > 0) pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            }
            pdf.save(`Invoice_${orderId}.pdf`);
        } catch (error) { 
            console.error("PDF Error:", error); 
        } finally { 
            setIsGenerating(false); 
        }
    };

    return (
        <Modal show={show} onHide={onHide} size="xl" centered backdrop="static" contentClassName="bg-body border-0 shadow-lg rounded-4 overflow-hidden">
            <Modal.Header className="bg-body border-secondary-subtle py-3 px-4 shadow-sm position-relative" style={{ zIndex: 10 }}>
                <div className="d-flex align-items-center">
                    <div className="bg-success bg-opacity-10 rounded-circle p-2 me-3 d-flex align-items-center justify-content-center" style={{ width: '45px', height: '45px' }}>
                        <FaFileInvoiceDollar className="text-success fs-5" />
                    </div>
                    <div>
                        <h4 className="mb-0 fw-bold text-body kh-kantumruy">{t('invoice.modal_title', 'ប័ណ្ណវិក្កយបត្រ / Invoice')}</h4>
                        <small className="text-body-secondary fw-medium">ID: {orderId}</small>
                    </div>
                </div>
                <div className="ms-auto d-flex flex-wrap gap-2">
                    <Button variant="outline-danger" size="sm" className="rounded-pill px-3 fw-bold hover-lift d-flex align-items-center" onClick={handleDownloadPDF} disabled={isGenerating}>
                        {isGenerating ? <Spinner size="sm" className="me-2"/> : <FaFilePdf className="me-2" />}
                        {isGenerating ? t('invoice.generating', 'Generating...') : t('invoice.pdf', 'PDF')}
                    </Button>
                    <Button variant="outline-success" size="sm" className="rounded-pill px-3 fw-bold hover-lift d-flex align-items-center" onClick={handleExportExcel}>
                        <FaFileExcel className="me-2" /> {t('invoice.excel', 'Excel')}
                    </Button>
                    <Button variant="dark" size="sm" className="rounded-pill px-4 fw-bold shadow-sm hover-lift d-flex align-items-center" onClick={handlePrint}>
                        <FaPrint className="me-2" /> {t('invoice.print', 'Print')}
                    </Button>
                    <Button variant="light" size="sm" className="rounded-circle border border-secondary-subtle text-body-secondary hover-lift ms-2 d-flex align-items-center justify-content-center" style={{width: '34px', height: '34px'}} onClick={onHide}>
                        <FaTimes />
                    </Button>
                </div>
            </Modal.Header>

            <Modal.Body className="bg-body-tertiary p-0 overflow-auto" style={{ maxHeight: '80vh' }}>
                <div ref={componentRef} className="print-container py-4">
                    
                    {pages.map((pageItems, pageIndex) => (
                        <div 
                            key={pageIndex} 
                            className="invoice-page mx-auto mb-4 position-relative bg-white" 
                            style={{ 
                                width: '210mm', height: '297mm', // A4 EXACT
                                boxShadow: '0 10px 30px rgba(0,0,0,0.1)', 
                                fontFamily: '"Kantumruy Pro", "Times New Roman", serif', 
                                padding: '10mm 12mm', 
                                pageBreakAfter: 'always',
                                display: 'flex', flexDirection: 'column', color: '#000',
                                borderRadius: '4px' // Tiny radius for screen, removed in print
                            }}
                        >
                            {/* --- HEADER --- */}
                            <Row className="mb-2">
                                <Col xs={7} className="d-flex align-items-center">
                                    <div>
                                        <h3 className="kh-moul mb-1" style={{ color: PRIMARY_COLOR }}>{companyNameEN}</h3>
                                        <div style={{fontSize: '0.75rem', fontWeight: '500'}}><FaPhoneAlt className="me-2 text-muted"/>{companyPhone}</div>
                                        <div style={{fontSize: '0.75rem', fontWeight: '500'}}><FaMapMarkerAlt className="me-2 text-muted"/>{displayAddress}</div>
                                        <div style={{fontSize: '0.75rem', fontWeight: '500'}}><FaEnvelope className="me-2 text-muted"/>{companyEmail}</div>
                                    </div>
                                </Col>
                                <Col xs={5} className="text-end">
                                    <h3 className="kh-moul mb-0 mt-1" style={{ color: PRIMARY_COLOR }}>{t('invoice.kh_title', 'វិក្កយបត្រ')}</h3>
                                    <h5 className="fw-bolder mb-2" style={{ color: PRIMARY_COLOR, letterSpacing: '2px' }}>INVOICE</h5>
                                    <Table borderless size="sm" className="mb-0 ms-auto" style={{ width: '85%', fontSize: '0.75rem', lineHeight: '0.1' }}>
                                        <tbody>
                                            <tr><td className="text-start pb-0 fw-bold">{t('invoice.inv_no', 'Inv No:')}</td><td className="text-end fw-bold text-danger pb-0">#{orderId}</td></tr>
                                            <tr><td className="text-start pb-0 fw-bold">{t('invoice.date', 'Date:')}</td><td className="text-end pb-0 fw-medium">{orderDate} {orderTime}</td></tr>
                                            <tr><td className="text-start pb-0 fw-bold">{t('invoice.sale_person', 'Sale person:')}</td><td className="text-end pb-0 fw-medium">{salesperson}</td></tr>
                                        </tbody>
                                    </Table>
                                </Col>
                            </Row>

                            <div className="mb-2" style={{ borderBottom: `2px solid ${PRIMARY_COLOR}` }}></div>

                            {/* --- CUSTOMER INFO --- */}
                            <div className="mb-2 p-2 rounded" style={{ backgroundColor: '#fcfcfc', border: `1px solid ${BORDER_COLOR}` }}>
                                <Row style={{fontSize: '0.8rem', lineHeight: '1.6'}}>
                                    <Col xs={6} className="px-3">
                                        <Row><Col xs={4} className="fw-bold">{t('invoice.customer_name', 'អតិថិជន (Name):')}</Col><Col xs={8} className="fw-bold">{customerName}</Col></Row>
                                        <Row><Col xs={4} className="fw-bold">{t('invoice.address', 'អាសយដ្ឋាន (Addr):')}</Col><Col xs={8} className="fw-medium">{customerAddress}</Col></Row>
                                    </Col>
                                    <Col xs={6} className="px-3">
                                        <Row><Col xs={5} className="fw-bold">{t('invoice.email', 'អ៊ីមែល (Email):')}</Col><Col xs={7} className="fw-medium">{customerEmail !== 'N/A' ? customerEmail : '-'}</Col></Row>
                                        <Row><Col xs={5} className="fw-bold">{t('invoice.phone', 'ទូរស័ព្ទ (Phone):')}</Col><Col xs={7} className="fw-medium">{customerPhone}</Col></Row>
                                        {dueDate !== 'N/A' && <Row><Col xs={5} className="fw-bold text-danger">{t('invoice.due_date', 'ថ្ងៃកំណត់ (Due):')}</Col><Col xs={7} className="fw-bold text-danger">{dueDate}</Col></Row>}
                                    </Col>
                                </Row>
                            </div>

                            {/* --- PRODUCT TABLE --- */}
                            <div className="flex-grow-1 mt-1">
                                <Table bordered size="sm" className="custom-table text-center align-middle mb-0" style={{ borderColor: BORDER_COLOR, fontSize: '0.8rem' }}>
                                    <thead style={{ backgroundColor: PRIMARY_COLOR, color: 'white' }}>
                                        <tr>
                                            <th style={{width: '5%', padding: '6px'}}>{t('invoice.col_no', 'ល.រ\nNo').split('\n').map((l, i) => <div key={i}>{l}</div>)}</th>
                                            <th className="text-start" style={{padding: '6px'}}>{t('invoice.col_desc', 'បរិយាយមុខទំនិញ\nDescription').split('\n').map((l, i) => <div key={i}>{l}</div>)}</th>
                                            <th style={{width: '8%', padding: '6px'}}>{t('invoice.col_unit', 'ឯកតា\nUnit').split('\n').map((l, i) => <div key={i}>{l}</div>)}</th>
                                            <th style={{width: '8%', padding: '6px'}}>{t('invoice.col_qty', 'បរិមាណ\nQty').split('\n').map((l, i) => <div key={i}>{l}</div>)}</th>
                                            <th className="text-end" style={{width: '12%', padding: '6px'}}>{t('invoice.col_uprice', 'តម្លៃឯកតា\nU.Price').split('\n').map((l, i) => <div key={i}>{l}</div>)}</th>
                                            <th className="text-end" style={{width: '10%', padding: '6px'}}>{t('invoice.col_discount', 'បញ្ចុះតម្លៃ\nDisc').split('\n').map((l, i) => <div key={i}>{l}</div>)}</th>
                                            <th className="text-end" style={{width: '15%', padding: '6px'}}>{t('invoice.col_total', 'សរុប\nTotal').split('\n').map((l, i) => <div key={i}>{l}</div>)}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pageItems.map((item, idx) => (
                                            <tr key={idx} style={{height: '26px'}}> 
                                                <td className="fw-medium">{(pageIndex * ITEMS_PER_PAGE) + idx + 1}</td>
                                                <td className="text-start fw-bold">{item.product?.productName}</td>
                                                <td className="fw-medium">{item.product?.baseUnit || '-'}</td>
                                                <td className="fw-medium">{item.quantity}</td>
                                                <td className="text-end fw-medium">${parseFloat(item.priceAtSale || item.unitCost)?.toFixed(2)}</td>
                                                <td className="text-end text-danger fw-medium">{item.discount > 0 ? `-$${parseFloat(item.discount).toFixed(2)}` : '-'}</td>
                                                <td className="text-end fw-bold">${parseFloat(item.subtotal || item.lineTotal)?.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                        {/* Fill empty rows to maintain strict height */}
                                        {[...Array(ITEMS_PER_PAGE - pageItems.length)].map((_, i) => (
                                            <tr key={`empty-${i}`} style={{ height: '26px' }}>
                                                <td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td><td></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>

                            {/* --- TOTALS & FOOTER --- */}
                            {pageIndex === pages.length - 1 ? (
                                <div className="mt-2">
                                    <Row>
                                        <Col xs={7}>
                                            <div className="h-100 p-2 d-flex flex-column justify-content-top rounded" style={{ backgroundColor: '#fcfcfc', border: `1px solid ${BORDER_COLOR}` }}>
                                                <h6 className="fw-bold mb-1" style={{fontSize: '0.85rem'}}>{t('invoice.payment_history', 'ប្រវត្តិបង់ប្រាក់ / Payment History:')}</h6>
                                                
                                                {/* --- FIX: Removed overflow-auto and maxHeight so all payments print --- */}
                                                {invoicePayments && invoicePayments.length > 0 ? (
                                                    <div className="mt-1">
                                                        <Table size="sm" borderless className="mb-0" style={{ fontSize: '0.75rem', lineHeight: '0.1' }}>
                                                            <thead>
                                                                <tr style={{ borderBottom: `1px solid ${BORDER_COLOR}` }}>
                                                                    <th className="py-1 px-1 text-muted">{t('invoice.pay_date', 'កាលបរិច្ឆេទ (Date)')}</th>
                                                                    <th className="py-1 px-1 text-muted">{t('invoice.pay_method', 'វិធីទូទាត់ (Method)')}</th>
                                                                    <th className="py-1 px-1 text-end text-muted">{t('invoice.pay_amount', 'ចំនួន (Amount)')}</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {invoicePayments.map((p, idx) => (
                                                                    <tr key={idx}>
                                                                        <td className="py-1 px-1 fw-medium">{new Date(p.paymentDate || p.payment_date).toLocaleDateString('en-GB')}</td>
                                                                        <td className="py-1 px-1 fw-medium">{p.paymentMethod || p.payment_method} {p.transactionRef || p.transaction_ref ? `(${p.transactionRef || p.transaction_ref})` : ''}</td>
                                                                        <td className="py-1 px-1 text-end fw-bold text-success">+${parseFloat(p.amountPaid || p.amount_paid).toFixed(2)}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </Table>
                                                    </div>
                                                ) : amountPaid > 0 ? (
                                                    <div className="mt-1 ps-2 fw-medium" style={{ fontSize: '0.75rem' }}>
                                                        {t('invoice.initial_payment', 'បង់ប្រាក់ដំបូង (Initial Payment):')} <span className="fw-bold text-success">${amountPaid.toFixed(2)}</span>
                                                    </div>
                                                ) : (
                                                    <div className="mt-1 ps-2 text-muted fw-medium" style={{ fontSize: '0.75rem' }}>
                                                        {t('invoice.no_payments', 'មិនទាន់មានការបង់ប្រាក់ (No payments yet)')}
                                                    </div>
                                                )}

                                                <div className="fw-bold mt-auto pt-2" style={{ color: PRIMARY_COLOR, fontSize: '0.85rem', borderTop: `1px dashed ${BORDER_COLOR}` }}>
                                                    {t('invoice.thank_you', 'សូមអរគុណ! (Thank You!)')}
                                                </div>
                                            </div>
                                        </Col>
                                        <Col xs={5}>
                                            <Table bordered size="sm" className="mb-0 align-middle custom-table" style={{ borderColor: BORDER_COLOR, fontSize: '0.85rem', lineHeight: '1.2' }}>
                                                <tbody>
                                                    <tr>
                                                        <td className="text-end pe-2 py-1">{t('invoice.subtotal', 'សរុប / Subtotal').split(' / ').map((t,i)=><React.Fragment key={i}>{i===1?<b>{t}</b>:t}{i===0?' / ':''}</React.Fragment>)}</td>
                                                        <td className="fw-bold text-end py-1" style={{width: '110px'}}>${subTotal.toFixed(2)}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="text-end pe-2 py-1">{t('invoice.discount', 'បញ្ចុះតម្លៃ / Discount').split(' / ').map((t,i)=><React.Fragment key={i}>{i===1?<b>{t}</b>:t}{i===0?' / ':''}</React.Fragment>)}</td>
                                                        <td className="fw-bold text-end text-danger py-1">-${discountAmount.toFixed(2)}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="text-end pe-2 py-1 fs-6" style={{ backgroundColor: '#f0f0f0' }}>{t('invoice.grand_total', 'សរុបរួម / Grand Total').split(' / ').map((t,i)=><React.Fragment key={i}>{i===1?<b>{t}</b>:t}{i===0?' / ':''}</React.Fragment>)}</td>
                                                        <td className="fw-bolder text-end fs-6 py-1" style={{ backgroundColor: '#f0f0f0' }}>${grandTotal.toFixed(2)}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="text-end pe-2 py-1 text-success">{t('invoice.paid', 'ប្រាក់បានបង់ / Paid').split(' / ').map((t,i)=><React.Fragment key={i}>{i===1?<b>{t}</b>:t}{i===0?' / ':''}</React.Fragment>)}</td>
                                                        <td className="text-end fw-bold text-success py-1">${amountPaid.toFixed(2)}</td>
                                                    </tr>
                                                    {!isFullyPaid && (
                                                        <tr>
                                                            <td className="text-end pe-2 py-1 text-danger">{t('invoice.balance', 'ប្រាក់នៅខ្វះ / Balance').split(' / ').map((t,i)=><React.Fragment key={i}>{i===1?<b>{t}</b>:t}{i===0?' / ':''}</React.Fragment>)}</td>
                                                            <td className="text-end fw-bold text-danger fs-6 py-1">${balanceDue.toFixed(2)}</td>
                                                        </tr>
                                                    )}
                                                    {isFullyPaid && change > 0 && (
                                                        <tr>
                                                            <td className="text-end pe-2 py-1">{t('invoice.change', 'ប្រាក់អាប់ / Change').split(' / ').map((t,i)=><React.Fragment key={i}>{i===1?<b>{t}</b>:t}{i===0?' / ':''}</React.Fragment>)}</td>
                                                            <td className="text-end fw-bold py-1">${change.toFixed(2)}</td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </Table>
                                        </Col>
                                    </Row>

                                    {/* SIGNATURES SPACE */}
                                    <Row className="text-center mt-3 pt-2" style={{height: '180px'}}>
                                        <Col xs={4}>
                                            <div className="mx-auto" style={{width: '160px'}}>
                                                <div style={{ borderBottom: '1px solid #000', marginTop: '90px', marginBottom: '6px' }}></div>
                                                <h6 className="fw-bold mb-0" style={{fontSize: '0.8rem'}}>{t('invoice.buyer_sig', "ហត្ថលេខា ឈ្មោះអ្នកទិញ\nBuyer's Signature").split('\n')[0]}</h6>
                                                <div className="text-muted fw-medium" style={{fontSize:'0.7rem'}}>{t('invoice.buyer_sig', "ហត្ថលេខា ឈ្មោះអ្នកទិញ\nBuyer's Signature").split('\n')[1]}</div>
                                            </div>
                                        </Col>
                                        <Col xs={4}>
                                            <div className="mx-auto" style={{width: '160px'}}>
                                                <div style={{ borderBottom: '1px solid #000', marginTop: '90px', marginBottom: '6px' }}></div>
                                                <h6 className="fw-bold mb-0" style={{fontSize: '0.8rem'}}>{t('invoice.deliverer_sig', "អ្នកប្រគល់ទំនិញ\nDelivered By").split('\n')[0]}</h6>
                                                <div className="text-muted fw-medium" style={{fontSize:'0.7rem'}}>{t('invoice.deliverer_sig', "អ្នកប្រគល់ទំនិញ\nDelivered By").split('\n')[1]}</div>
                                            </div>
                                        </Col>
                                        <Col xs={4}>
                                            <div className="mx-auto" style={{width: '160px'}}>
                                                <div style={{ borderBottom: '1px solid #000', marginTop: '90px', marginBottom: '6px' }}></div>
                                                <h6 className="fw-bold mb-0" style={{fontSize: '0.8rem'}}>{t('invoice.seller_sig', "ហត្ថលេខា និងត្រាអ្នកលក់\nSeller's Signature & Stamp").split('\n')[0]}</h6>
                                                <div className="text-muted fw-medium" style={{fontSize:'0.7rem'}}>{t('invoice.seller_sig', "ហត្ថលេខា និងត្រាអ្នកលក់\nSeller's Signature & Stamp").split('\n')[1]}</div>
                                            </div>
                                        </Col>
                                    </Row>
                                </div>
                            ) : (
                                <div className="text-center mt-auto pt-2 fw-medium text-muted" style={{fontSize: '0.8rem'}}>
                                    Page {pageIndex + 1} of {pages.length} - {t('invoice.continued', 'មានបន្តនៅទំព័របន្ទាប់ (Continued)')}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </Modal.Body>
            
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Battambang:wght@400;700&family=Moul&family=Kantumruy+Pro:wght@400;500;600;700&display=swap');
                
                .kh-moul { font-family: "Moul", serif; font-weight: 400; }
                .kh-kantumruy { font-family: "Kantumruy Pro", sans-serif; }
                
                .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s; }
                .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 5px 15px rgba(0,0,0,0.1) !important; }
                
                .custom-table, .custom-table th, .custom-table td { border: 1px solid ${BORDER_COLOR} !important; }
                
                @media print { 
                    @page { size: A4 portrait; margin: 0; }
                    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background-color: white; }
                    body * { visibility: hidden; } 
                    .print-container, .print-container * { visibility: visible; } 
                    .print-container { position: absolute; left: 0; top: 0; width: 100%; padding: 0 !important; }
                    .invoice-page { margin: 0 !important; page-break-after: always; box-shadow: none !important; border: none !important; border-radius: 0 !important; }
                    .invoice-page:last-child { page-break-after: auto; }
                }
            `}</style>
        </Modal>
    );
};

export default InvoiceModal;