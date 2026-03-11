import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { purchaseService } from '../api/purchaseService.js';
import { supplierService } from '../api/supplierService';
import { productService } from '../api/productService';
import { Container, Table, Button, Card, Row, Col, Form, InputGroup, Spinner, Badge, Modal, Pagination } from 'react-bootstrap';
import { FaArrowLeft, FaSave, FaPlus, FaTrash, FaFileUpload, FaFileInvoice, FaCheck, FaTimes, FaSearch, FaFilter, FaSortAmountDown, FaEye, FaEdit, FaBoxOpen, FaUserTie, FaMoneyBillWave, FaShoppingBag } from 'react-icons/fa';

// ==========================================
// 1. HELPER COMPONENT: SUPPLIER SEARCH
// ==========================================
const SupplierSearchInput = ({ suppliers, value, onChange }) => {
    const { t } = useTranslation();
    const [searchTerm, setSearchTerm] = useState('');
    const [showList, setShowList] = useState(false);
    const wrapperRef = useRef(null);

    useEffect(() => {
        const selected = suppliers.find(s => s.supplierId === value);
        setSearchTerm(selected ? selected.supplierName : '');
    }, [value, suppliers]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setShowList(false);
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const filteredSuppliers = suppliers.filter(s => 
        s.supplierName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.phone?.includes(searchTerm)
    );

    return (
        <div ref={wrapperRef} className="position-relative">
            <InputGroup className="hover-border-theme transition-all rounded-3 overflow-hidden border border-secondary-subtle">
                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2"><FaUserTie className="text-body-secondary"/></InputGroup.Text>
                <Form.Control
                    type="text"
                    className="border-0 bg-body-tertiary text-body shadow-none py-2 px-2 custom-search-input"
                    placeholder={t('purchase.search_supplier_placeholder', 'ស្វែងរកអ្នកផ្គត់ផ្គង់ (Search Supplier)...')}
                    value={searchTerm}
                    onChange={(e) => { 
                        setSearchTerm(e.target.value); 
                        setShowList(true); 
                        if(value) onChange(''); 
                    }}
                    onFocus={() => setShowList(true)}
                    autoComplete="off"
                />
            </InputGroup>
            
            {showList && (searchTerm || suppliers.length > 0) && (
                <div className="position-absolute w-100 bg-body border border-secondary-subtle shadow-lg rounded-4 start-0 mt-2 overflow-hidden" style={{ zIndex: 1050, maxHeight: '250px', overflowY: 'auto' }}>
                    {filteredSuppliers.length > 0 ? (
                        filteredSuppliers.map(s => (
                            <div 
                                key={s.supplierId} 
                                className="p-3 border-bottom border-secondary-subtle hover-bg-tertiary transition-all"
                                style={{cursor:'pointer'}}
                                onMouseDown={(e) => { 
                                    e.preventDefault(); 
                                    setSearchTerm(s.supplierName);
                                    onChange(s.supplierId); 
                                    setShowList(false);
                                }}
                            >
                                <div className="fw-bold text-body fs-6">{s.supplierName}</div>
                                <div className="text-body-secondary small mt-1">{s.phone || t('purchase.no_phone', 'គ្មានលេខទូរស័ព្ទ (No phone)')}</div>
                            </div>
                        ))
                    ) : (
                        <div className="p-4 text-body-secondary small text-center">{t('purchase.no_supplier_found', 'រកមិនឃើញអ្នកផ្គត់ផ្គង់ (No results)')}</div>
                    )}
                </div>
            )}
        </div>
    );
};

// ==========================================
// 2. HELPER COMPONENT: PRODUCT SEARCH
// ==========================================
const ProductSearchInput = ({ products, value, onChange }) => {
    const { t } = useTranslation();
    const [searchTerm, setSearchTerm] = useState('');
    const [showList, setShowList] = useState(false);
    const wrapperRef = useRef(null);

    useEffect(() => {
        const selected = products.find(p => p.product.productId === value);
        setSearchTerm(selected ? selected.product.productName : '');
    }, [value, products]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setShowList(false);
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const filteredProducts = products.filter(p => 
        p.product.productName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div ref={wrapperRef} className="position-relative">
            <InputGroup className="hover-border-theme transition-all rounded-3 overflow-hidden border border-secondary-subtle">
                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2"><FaBoxOpen className="text-body-secondary"/></InputGroup.Text>
                <Form.Control
                    type="text"
                    className={`border-0 bg-body-tertiary text-body shadow-none py-2 px-2 custom-search-input ${!value && searchTerm ? "is-invalid" : ""}`}
                    placeholder={t('purchase.type_product_placeholder', 'វាយឈ្មោះទំនិញ (Type Product)...')}
                    value={searchTerm}
                    onChange={(e) => { 
                        setSearchTerm(e.target.value); 
                        setShowList(true); 
                        if(value) onChange(''); 
                    }}
                    onFocus={() => setShowList(true)}
                    autoComplete="off"
                />
            </InputGroup>

            {showList && searchTerm && (
                <div className="position-absolute w-100 bg-body border border-secondary-subtle shadow-lg rounded-4 start-0 mt-2 overflow-hidden" style={{ zIndex: 1050, maxHeight: '350px', overflowY: 'auto' }}>
                    {filteredProducts.length > 0 ? (
                        filteredProducts.map(p => (
                            <div 
                                key={p.product.productId} 
                                className="p-3 border-bottom border-secondary-subtle hover-bg-tertiary transition-all position-relative"
                                style={{cursor:'pointer'}}
                                onMouseDown={(e) => { 
                                    e.preventDefault(); 
                                    setSearchTerm(p.product.productName);
                                    onChange(p.product.productId); 
                                    setShowList(false);
                                }}
                            >
                                <div className="position-absolute top-0 start-0 h-100" style={{ width: '4px', backgroundColor: p.quantity <= 0 ? 'var(--bs-danger)' : 'var(--bs-success)' }}></div>
                                
                                <div className="d-flex justify-content-between align-items-start ps-2 mb-2 gap-2">
                                    <div className="fw-bold text-body text-break" style={{ fontSize: '0.95rem', lineHeight: '1.3' }}>
                                        {p.product.productName}
                                    </div>
                                    <div className="fw-bolder text-success bg-success bg-opacity-10 px-2 py-1 rounded-3 small flex-shrink-0">
                                        ${p.product.costPrice?.toFixed(2) || '0.00'}
                                    </div>
                                </div>
                                
                                <div className="d-flex flex-wrap justify-content-between align-items-center ps-2 gap-2">
                                    <div className="text-body-secondary" style={{ fontSize: '0.85rem' }}>
                                        {t('purchase.stock', 'ស្តុក(Stock)')}: <span className={p.quantity <= 0 ? "text-danger fw-bolder" : "text-body fw-bolder"}>{p.quantity} {p.product.baseUnit}</span>
                                    </div>
                                    
                                    {p.product.conversionRate > 1 && (
                                        <div className="bg-body-tertiary border border-secondary-subtle text-body-secondary px-2 py-1 rounded-pill fw-medium" style={{ fontSize: '0.7rem' }}>
                                            1 {p.product.purchaseUnit} = {p.product.conversionRate} {p.product.baseUnit}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="p-4 text-body-secondary small text-center">{t('purchase.no_product_found', 'រកមិនឃើញទំនិញ (No results)')}</div>
                    )}
                </div>
            )}
        </div>
    );
};

// ==========================================
// 3. MAIN COMPONENT: PURCHASE ORDER
// ==========================================
const PurchaseOrder = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const THEME_COLOR = "#66cc66";
    const branchId = localStorage.getItem('selectedBranchId');
    const companyId = localStorage.getItem('selectedCompanyId');

    // --- Responsive State ---
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    // --- VIEW STATE ---
    const [view, setView] = useState('list');
    
    // --- DATA STATE ---
    const [purchases, setPurchases] = useState([]);
    const [suppliers, setSuppliers] = useState([]); 
    const [loadingList, setLoadingList] = useState(false);

    // --- FILTER & SORT STATE ---
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [filterPaymentStatus, setFilterPaymentStatus] = useState('');
    const [filterSupplier, setFilterSupplier] = useState(''); 
    const [sortBy, setSortBy] = useState('dateNewest'); 
    
    // --- PAGINATION STATE ---
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    // --- MODAL STATES ---
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedPurchase, setSelectedPurchase] = useState(null);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [uploadPurchaseId, setUploadPurchaseId] = useState(null);
    const [fileToUpload, setFileToUpload] = useState(null);
    const [uploading, setUploading] = useState(false);

    // --- PAYMENT MODAL STATES ---
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentPurchase, setPaymentPurchase] = useState(null);
    const [payAmount, setPayAmount] = useState('');
    const [payMethod, setPayMethod] = useState('Cash');
    const [payRef, setPayRef] = useState('');
    const [paying, setPaying] = useState(false);

    // --- FORM STATE ---
    const [products, setProducts] = useState([]);
    const [loadingForm, setLoadingForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    
    const [supplierId, setSupplierId] = useState('');
    const [description, setDescription] = useState('');
    const [status, setStatus] = useState('Pending');
    const [invoiceFile, setInvoiceFile] = useState(null);
    const [items, setItems] = useState([{ productId: '', quantity: 1, unitCost: 0, lineTotal: 0 }]);
    
    // Form Payment State
    const [paymentStatus, setPaymentStatus] = useState('Unpaid');
    const [amountPaid, setAmountPaid] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('Cash');

    // ==========================
    // 1. INITIAL LOAD
    // ==========================
    useEffect(() => {
        loadPurchasesAndSuppliers();
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [branchId]);

    const loadPurchasesAndSuppliers = async () => {
        setLoadingList(true);
        try {
            const [purData, supData] = await Promise.all([
                purchaseService.getAll(branchId),
                supplierService.getAll(companyId, 0, 100) 
            ]);
            setPurchases(purData || []);
            setSuppliers(supData.content || supData || []);
        } catch (err) {
            console.error("Failed to load list data:", err);
        } finally {
            setLoadingList(false);
        }
    };

    const loadDependencies = async () => {
        setLoadingForm(true);
        try {
            const prodData = await productService.getBranchInventory(branchId);
            setProducts(prodData);
        } catch (err) { alert(t('purchase.error_load_products', 'Failed to load products.')); }
        finally { setLoadingForm(false); }
    };

    // ==========================
    // 2. SEARCH, FILTER, SORT
    // ==========================
    const getProcessedData = () => {
        let data = [...purchases];
        
        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            data = data.filter(p => 
                p.purchaseId?.toLowerCase().includes(lower) || 
                p.supplier?.supplierName?.toLowerCase().includes(lower)
            );
        }
        if (filterStatus) data = data.filter(p => p.status === filterStatus);
        if (filterPaymentStatus) data = data.filter(p => p.paymentStatus === filterPaymentStatus);
        if (filterSupplier) data = data.filter(p => p.supplier?.supplierId === filterSupplier);

        data.sort((a, b) => {
            if (sortBy === 'dateNewest') return new Date(b.purchaseDate) - new Date(a.purchaseDate);
            if (sortBy === 'dateOldest') return new Date(a.purchaseDate) - new Date(b.purchaseDate);
            if (sortBy === 'costHigh') return b.totalCost - a.totalCost;
            if (sortBy === 'costLow') return a.totalCost - b.totalCost;
            return 0;
        });
        return data;
    };

    const processedData = getProcessedData();
    const totalPages = Math.ceil(processedData.length / itemsPerPage);
    const currentData = processedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const renderPaginationItems = () => {
        let pageItems = [];
        let startPage = 1;
        let endPage = totalPages;

        if (isMobile) {
            const maxVisible = 5;
            if (totalPages > maxVisible) {
                const half = Math.floor(maxVisible / 2);
                startPage = Math.max(currentPage - half, 1);
                endPage = startPage + maxVisible - 1;
                if (endPage > totalPages) {
                    endPage = totalPages;
                    startPage = Math.max(endPage - maxVisible + 1, 1);
                }
            }
        }

        for (let number = startPage; number <= endPage; number++) {
            pageItems.push(
                <Pagination.Item key={number} active={number === currentPage} onClick={() => setCurrentPage(number)} className="border-0 rounded-circle mx-1">
                    {number}
                </Pagination.Item>
            );
        }
        return pageItems;
    };

    // ==========================
    // 3. ACTION HANDLERS
    // ==========================
    const handleStatusUpdate = async (id, newStatus) => {
        const confirmMsg = newStatus === 'Received' 
            ? t('purchase.confirm_receive_msg', "តើអ្នកប្រាកដទេ? ការប្តូរស្ថានភាពទៅជា 'Received' នឹងបន្ថែមចំនួនទំនិញចូលក្នុងស្តុកភ្លាមៗ។") 
            : t('purchase.confirm_cancel_msg', "តើអ្នកពិតជាចង់ 'បោះបង់ (Cancel)' ការបញ្ជាទិញនេះមែនទេ?");
        
        if (window.confirm(confirmMsg)) {
            try {
                await purchaseService.updateStatus(id, newStatus);
                loadPurchasesAndSuppliers(); 
                if (selectedPurchase) setShowDetailsModal(false); 
            } catch (err) {
                alert(t('purchase.error_update_status', 'បរាជ័យក្នុងការកែប្រែស្ថានភាព (Failed to update status).'));
            }
        }
    };

    const handleOpenUpload = (id) => {
        setUploadPurchaseId(id);
        setFileToUpload(null);
        setShowUploadModal(true);
    };

    const handleSubmitUpload = async (e) => {
        e.preventDefault();
        if (!fileToUpload) return alert(t('purchase.alert_select_file', 'សូមជ្រើសរើសឯកសារជាមុនសិន!'));

        setUploading(true);
        try {
            await purchaseService.uploadInvoice(uploadPurchaseId, fileToUpload);
            alert(t('purchase.success_upload', 'បញ្ចូលវិក្កយបត្រជោគជ័យ! (Upload Successful)'));
            setShowUploadModal(false);
            loadPurchasesAndSuppliers(); 
        } catch (err) {
            alert(t('purchase.error_upload', 'បរាជ័យក្នុងការបញ្ចូលឯកសារ (Upload Failed)'));
        } finally {
            setUploading(false);
        }
    };

    const handleViewDetails = (purchase) => {
        setSelectedPurchase(purchase);
        setShowDetailsModal(true);
    };

    // --- ADD PAYMENT HANDLERS ---
    const handleOpenPayment = (purchase) => {
        const payments = purchase.payments || [];
        const totalPaidSoFar = payments.length > 0 
            ? payments.reduce((sum, p) => sum + (parseFloat(p.amountPaid || p.amount_paid) || 0), 0)
            : (parseFloat(purchase.amountPaid || purchase.amount_paid) || 0);
        
        const balance = purchase.totalCost - totalPaidSoFar;

        setPaymentPurchase(purchase);
        setPayAmount(balance > 0 ? balance.toFixed(2) : '');
        setPayMethod('Cash');
        setPayRef('');
        setShowPaymentModal(true);
    };

    const handleSubmitPayment = async (e) => {
        e.preventDefault();
        if (!paymentPurchase?.purchaseId) return alert(t('purchase.error_invoice_not_found', 'រកមិនឃើញវិក្កយបត្របញ្ជាទិញ!'));

        if (!window.confirm(t('purchase.confirm_payment_msg', 'តើអ្នកពិតជាចង់រក្សាទុកការបង់ប្រាក់នេះមែនទេ?'))) return;

        setPaying(true);
        try {
            await purchaseService.addPayment(paymentPurchase.purchaseId, {
                amountToPay: parseFloat(payAmount),
                paymentMethod: payMethod,
                transactionRef: payRef
            });
            
            setShowPaymentModal(false);
            loadPurchasesAndSuppliers(); 
            alert(t('purchase.success_payment', 'ការបង់ប្រាក់ជោគជ័យ (Payment added successfully).'));
        } catch (err) {
            console.error(err);
            alert(t('purchase.error_payment', 'ការបង់ប្រាក់បរាជ័យ (Failed to add payment).'));
        } finally {
            setPaying(false);
        }
    };

    const switchToForm = () => {
        setView('form');
        loadDependencies();
        resetForm();
    };

    const resetForm = () => {
        setSupplierId('');
        setDescription('');
        setStatus('Pending');
        setItems([{ productId: '', quantity: 1, unitCost: 0, lineTotal: 0 }]);
        setInvoiceFile(null);
        setPaymentStatus('Unpaid');
        setAmountPaid('');
        setPaymentMethod('Cash');
    };

    // ==========================
    // 4. FORM LOGIC 
    // ==========================
    const updateItem = (index, field, value) => {
        const newItems = [...items];
        newItems[index][field] = value;

        if (field === 'productId') {
            const selectedProd = products.find(p => p.product.productId === value);
            if (selectedProd) {
                newItems[index].unitCost = selectedProd.product.costPrice || 0;
            }
        }

        const qty = parseFloat(newItems[index].quantity) || 0;
        const cost = parseFloat(newItems[index].unitCost) || 0;
        newItems[index].lineTotal = qty * cost;
        
        setItems(newItems);
    };

    const addItem = () => setItems([...items, { productId: '', quantity: 1, unitCost: 0, lineTotal: 0 }]);
    const removeItem = (index) => setItems(items.filter((_, i) => i !== index));
    const grandTotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const balanceDue = grandTotal - (parseFloat(amountPaid) || 0);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!supplierId) return alert(t('purchase.alert_select_supplier', 'សូមជ្រើសរើសអ្នកផ្គត់ផ្គង់ជាមុនសិន!'));
        if (items.some(i => !i.productId || i.quantity <= 0)) return alert(t('purchase.alert_check_items', 'សូមពិនិត្យមើលទំនិញម្តងទៀត!'));

        if (!window.confirm(t('purchase.confirm_submit_order', 'តើអ្នកពិតជាចង់បញ្ជាក់ការបញ្ជាទិញនេះមែនទេ?'))) return;

        setSubmitting(true);
        try {
            const purchaseData = {
                supplierId, 
                branchId, 
                description, 
                status, 
                paymentStatus,
                amountPaid: parseFloat(amountPaid) || 0,
                paymentMethod,
                totalCost: grandTotal,
                items: items.map(i => ({ productId: i.productId, quantity: parseInt(i.quantity), unitCost: parseFloat(i.unitCost) }))
            };
            await purchaseService.create(purchaseData, invoiceFile);
            
            setView('list');
            resetForm();
            loadPurchasesAndSuppliers();
        } catch (err) {
            alert(t('purchase.error_submit', 'ប្រតិបត្តិការបរាជ័យ! (Failed to save purchase)'));
        } finally {
            setSubmitting(false);
        }
    };

    // ==========================
    // 5. UI RENDER
    // ==========================
    
    // --- LIST VIEW ---
    if (view === 'list') {
        return (
            <Container fluid className="px-0 theme-transition position-relative min-vh-100 pb-5">
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                    <div>
                        <Button variant="link" className="text-decoration-none text-body-secondary p-0 mb-1 hover-text-theme transition-all" onClick={() => navigate('/dashboard')}>
                            <FaArrowLeft className="me-2"/> {t('common.back', 'ត្រលប់ក្រោយ (Back)')}
                        </Button>
                        <h2 className="fw-bolder text-body mb-0 kh-moul fs-3 fs-md-2 d-flex align-items-center gap-3">
                            <div className="bg-body-tertiary p-2 rounded-3 border border-secondary-subtle d-none d-md-block">
                                <FaShoppingBag className="text-body-secondary fs-4" />
                            </div>
                            {t('purchase.history_title', 'ប្រវត្តិការបញ្ជាទិញ (Purchase History)')}
                        </h2>
                    </div>
                    <Button 
                        style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} 
                        className="px-4 py-2 fw-bold shadow-sm rounded-pill text-white d-none d-md-flex align-items-center hover-lift custom-bg-theme" 
                        onClick={switchToForm}
                    >
                        <FaPlus className="me-2"/> {t('purchase.new_purchase', 'បង្កើតការបញ្ជាទិញ (New Purchase)')}
                    </Button>
                </div>

                <Card className="bg-body border-0 shadow-sm rounded-4 mb-4 p-2 p-md-3 theme-transition">
                    <Row className="g-3 align-items-center m-0">
                        <Col xs={12} sm={6} md={3} className="px-2">
                            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                                <InputGroup.Text className="bg-body-tertiary border-0 ps-4 pe-2"><FaSearch className="text-body-secondary"/></InputGroup.Text>
                                <Form.Control 
                                    className="border-0 bg-body-tertiary text-body shadow-none py-2 px-2" 
                                    placeholder={t('purchase.search_id', 'ស្វែងរក ID...')}
                                    value={searchTerm} 
                                    onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }} 
                                />
                            </InputGroup>
                        </Col>
                        <Col xs={12} sm={6} md={2} className="px-2">
                            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2 d-none d-sm-flex"><FaUserTie className="text-body-secondary"/></InputGroup.Text>
                                <Form.Select className="shadow-none border-0 bg-body-tertiary text-body py-2 px-2" value={filterSupplier} onChange={e => { setFilterSupplier(e.target.value); setCurrentPage(1); }}>
                                    <option value="">{t('purchase.all_suppliers', 'គ្រប់អ្នកផ្គត់ផ្គង់')}</option>
                                    {suppliers.map(s => <option key={s.supplierId} value={s.supplierId}>{s.supplierName}</option>)}
                                </Form.Select>
                            </InputGroup>
                        </Col>
                        <Col xs={12} sm={6} md={2} className="px-2">
                            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2 d-none d-sm-flex"><FaFilter className="text-body-secondary"/></InputGroup.Text>
                                <Form.Select className="shadow-none border-0 bg-body-tertiary text-body py-2 px-2" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setCurrentPage(1); }}>
                                    <option value="">{t('purchase.status', 'ស្ថានភាព')}</option>
                                    <option value="Pending">{t('purchase.status_pending', 'រង់ចាំ (Pending)')}</option>
                                    <option value="Received">{t('purchase.status_received', 'ទទួលបាន (Received)')}</option>
                                    <option value="Cancelled">{t('purchase.status_cancelled', 'បោះបង់ (Cancelled)')}</option>
                                </Form.Select>
                            </InputGroup>
                        </Col>
                        <Col xs={12} sm={6} md={2} className="px-2">
                            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2 d-none d-sm-flex"><FaMoneyBillWave className="text-body-secondary"/></InputGroup.Text>
                                <Form.Select className="shadow-none border-0 bg-body-tertiary text-body py-2 px-2" value={filterPaymentStatus} onChange={e => { setFilterPaymentStatus(e.target.value); setCurrentPage(1); }}>
                                    <option value="">{t('purchase.payment', 'បង់ប្រាក់')}</option>
                                    <option value="Paid">{t('purchase.payment_paid', 'បានបង់ (Paid)')}</option>
                                    <option value="Partial">{t('purchase.payment_partial', 'បង់ខ្លះ (Partial)')}</option>
                                    <option value="Unpaid">{t('purchase.payment_unpaid', 'ជំពាក់ (Unpaid)')}</option>
                                </Form.Select>
                            </InputGroup>
                        </Col>
                        <Col xs={12} sm={6} md={2} className="px-2">
                            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2 d-none d-sm-flex"><FaSortAmountDown className="text-body-secondary"/></InputGroup.Text>
                                <Form.Select className="shadow-none border-0 bg-body-tertiary text-body py-2 px-2" value={sortBy} onChange={e => setSortBy(e.target.value)}>
                                    <option value="dateNewest">{t('common.sort_newest', 'ថ្មី->ចាស់')}</option>
                                    <option value="dateOldest">{t('common.sort_oldest', 'ចាស់->ថ្មី')}</option>
                                    <option value="costHigh">{t('common.sort_cost_high', 'តម្លៃខ្ពស់')}</option>
                                    <option value="costLow">{t('common.sort_cost_low', 'តម្លៃទាប')}</option>
                                </Form.Select>
                            </InputGroup>
                        </Col>
                        <Col xs={12} md={1} className="text-start text-md-end px-2 mt-3 mt-md-0">
                            <Badge bg="secondary" className="px-3 py-2 rounded-pill fw-medium fs-6 bg-opacity-10 text-body border border-secondary-subtle w-100">
                                {t('common.total', 'សរុប:')} <span className="fw-bolder" style={{color: THEME_COLOR}}>{processedData.length}</span>
                            </Badge>
                        </Col>
                    </Row>
                </Card>

                <div className="d-none d-md-block">
                    <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden mb-4 theme-transition">
                        <Table hover responsive className="align-middle mb-0 text-body custom-table">
                            <thead className="bg-body-tertiary text-body-secondary text-uppercase x-small border-bottom border-secondary-subtle">
                                <tr>
                                    <th className="ps-4 py-3 border-0 fw-bold">{t('purchase.table_date', 'កាលបរិច្ឆេទ (Date)')}</th>
                                    <th className="border-0 fw-bold">{t('purchase.table_supplier', 'អ្នកផ្គត់ផ្គង់ (Supplier)')}</th>
                                    <th className="border-0 fw-bold">{t('purchase.table_total', 'តម្លៃសរុប (Total)')}</th>
                                    <th className="border-0 fw-bold">{t('purchase.table_payment', 'ការបង់ប្រាក់ (Payment)')}</th>
                                    <th className="border-0 fw-bold">{t('purchase.table_status', 'ស្ថានភាព (Status)')}</th>
                                    <th className="border-0 fw-bold">{t('purchase.table_invoice', 'វិក្កយបត្រ (Invoice)')}</th>
                                    <th className="text-end border-0 fw-bold pe-4">{t('purchase.table_action', 'សកម្មភាព (Action)')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loadingList ? (
                                    <tr><td colSpan="7" className="text-center py-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></td></tr>
                                ) : currentData.length > 0 ? (
                                    currentData.map(p => (
                                        <tr key={p.purchaseId} className="hover-lift-subtle transition-all">
                                            <td className="ps-4 py-3 text-body-secondary fw-medium">{new Date(p.purchaseDate).toLocaleDateString()}</td>
                                            <td>
                                                <div className="d-flex align-items-center">
                                                    <div className="bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3 text-primary flex-shrink-0" style={{width: '35px', height: '35px'}}>
                                                        <FaUserTie size={14} />
                                                    </div>
                                                    <span className="fw-bold text-body fs-6">{p.supplier?.supplierName || 'Unknown'}</span>
                                                </div>
                                            </td>
                                            <td className="fw-bolder fs-6" style={{color: THEME_COLOR}}>${p.totalCost.toFixed(2)}</td>
                                            <td>
                                                <Badge bg={p.paymentStatus === 'Paid' ? 'success' : p.paymentStatus === 'Partial' ? 'warning' : 'danger'} text={p.paymentStatus === 'Partial' ? 'dark' : 'white'} className="px-3 py-2 rounded-pill fw-medium">
                                                    {p.paymentStatus === 'Paid' ? t('purchase.payment_paid', 'បានបង់') : p.paymentStatus === 'Partial' ? t('purchase.payment_partial', 'បង់ខ្លះ') : t('purchase.payment_unpaid', 'ជំពាក់')}
                                                </Badge>
                                            </td>
                                            <td>
                                                <Badge bg={p.status === 'Received' ? 'success' : p.status === 'Cancelled' ? 'danger' : 'warning'} text={p.status === 'Pending' ? 'dark' : 'white'} className="px-3 py-2 rounded-pill fw-medium">
                                                    {p.status}
                                                </Badge>
                                            </td>
                                            
                                            <td>
                                                {p.invoiceUrl ? (
                                                    <div className="d-flex align-items-center gap-2">
                                                        <a 
                                                            href={`http://localhost:8080/api/images/${p.invoiceUrl}`} 
                                                            target="_blank" 
                                                            rel="noreferrer" 
                                                            className="text-decoration-none text-info d-flex align-items-center fw-medium"
                                                        >
                                                            {p.invoiceUrl.toLowerCase().endsWith('.pdf') ? (
                                                                <><FaFileInvoice className="me-1" style={{color: '#ff5722'}}/> PDF</>
                                                            ) : (
                                                                <><FaFileInvoice className="me-1"/> រូបភាព</>
                                                            )}
                                                        </a>
                                                        {p.status === 'Pending' && (
                                                            <Button variant="light" size="sm" className="p-0 border-0 text-muted ms-2 bg-transparent" onClick={() => handleOpenUpload(p.purchaseId)} title="ប្តូរឯកសារ">
                                                                <FaEdit/>
                                                            </Button>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <Button variant="outline-secondary" size="sm" className="rounded-pill px-3 py-1" onClick={() => handleOpenUpload(p.purchaseId)}>
                                                        <FaFileUpload className="me-1"/> {t('purchase.upload_invoice', 'បញ្ចូលឯកសារ')}
                                                    </Button>
                                                )}
                                            </td>

                                            <td className="text-end pe-4">
                                                <div className="d-flex justify-content-end gap-2">
                                                    {p.paymentStatus !== 'Paid' && p.status !== 'Cancelled' && (
                                                        <Button variant="outline-success" size="sm" className="rounded-circle shadow-sm hover-lift d-flex align-items-center justify-content-center bg-body" style={{width: '38px', height: '38px'}} onClick={() => handleOpenPayment(p)} title={t('purchase.add_payment', 'បន្ថែមប្រាក់ (Add Payment)')}>
                                                            <FaMoneyBillWave/>
                                                        </Button>
                                                    )}
                                                    <Button variant="outline-primary" size="sm" className="rounded-circle shadow-sm border-secondary-subtle hover-lift d-flex align-items-center justify-content-center bg-body" style={{width: '38px', height: '38px'}} onClick={() => handleViewDetails(p)} title={t('purchase.view_details', 'មើលលម្អិត (View)')}>
                                                        <FaEye/>
                                                    </Button>
                                                    {p.status === 'Pending' && (
                                                        <Button 
                                                            variant="outline-danger" size="sm" className="rounded-circle shadow-sm border-secondary-subtle hover-lift d-flex align-items-center justify-content-center bg-body" style={{width: '38px', height: '38px'}}
                                                            title={t('common.cancel', 'បោះបង់ (Cancel)')}
                                                            onClick={() => handleStatusUpdate(p.purchaseId, 'Cancelled')}
                                                        >
                                                            <FaTimes/>
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan="7" className="text-center py-5 text-body-secondary">{t('purchase.no_records', 'មិនមានទិន្នន័យការបញ្ជាទិញទេ។ (No records found)')}</td></tr>
                                )}
                            </tbody>
                        </Table>
                    </Card>
                </div>

                {/* --- MOBILE LIST VIEW --- */}
                <div className="d-md-none mb-5 pb-5">
                    {loadingList ? (
                        <div className="text-center py-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></div>
                    ) : currentData.length > 0 ? (
                        <Row className="g-3">
                            {currentData.map(p => (
                                <Col xs={12} key={p.purchaseId}>
                                    <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden h-100 theme-transition position-relative">
                                        <div className="position-absolute top-0 start-0 h-100" style={{ width: '4px', backgroundColor: p.status === 'Received' ? '#66cc66' : p.status === 'Cancelled' ? '#dc3545' : '#ffc107' }}></div>
                                        <Card.Body className="p-3 ps-4" onClick={() => handleViewDetails(p)}>
                                            <div className="d-flex justify-content-between align-items-start mb-2">
                                                <div>
                                                    <div className="fw-bolder text-body fs-6">{p.supplier?.supplierName || 'Unknown'}</div>
                                                    <div className="text-body-secondary small"><FaShoppingBag className="me-1"/> {p.purchaseId}</div>
                                                </div>
                                                <Badge bg={p.status === 'Received' ? 'success' : p.status === 'Cancelled' ? 'danger' : 'warning'} text={p.status === 'Pending' ? 'dark' : 'white'} className="px-2 py-1 rounded-pill fw-medium">
                                                    {p.status}
                                                </Badge>
                                            </div>
                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <div className="text-body-secondary small">{new Date(p.purchaseDate).toLocaleDateString()}</div>
                                                <Badge bg={p.paymentStatus === 'Paid' ? 'success' : p.paymentStatus === 'Partial' ? 'warning' : 'danger'} text={p.paymentStatus === 'Partial' ? 'dark' : 'white'} className="px-2 py-1 rounded-pill fw-medium">
                                                    {p.paymentStatus === 'Paid' ? t('purchase.payment_paid', 'បានបង់') : p.paymentStatus === 'Partial' ? t('purchase.payment_partial', 'បង់ខ្លះ') : t('purchase.payment_unpaid', 'ជំពាក់')}
                                                </Badge>
                                            </div>
                                            <div className="d-flex justify-content-between align-items-end">
                                                <div className="fw-bolder fs-4" style={{color: THEME_COLOR}}>${p.totalCost.toFixed(2)}</div>
                                                <div className="d-flex gap-2">
                                                    {p.paymentStatus !== 'Paid' && p.status !== 'Cancelled' && (
                                                        <Button variant="outline-success" size="sm" className="rounded-circle shadow-sm bg-body" style={{width:'38px', height:'38px'}} onClick={(e) => { e.stopPropagation(); handleOpenPayment(p); }}><FaMoneyBillWave/></Button>
                                                    )}
                                                    {p.status === 'Pending' && (
                                                        <Button variant="outline-danger" size="sm" className="rounded-circle shadow-sm bg-body border-secondary-subtle" style={{width:'38px', height:'38px'}} onClick={(e) => { e.stopPropagation(); handleStatusUpdate(p.purchaseId, 'Cancelled'); }}><FaTimes/></Button>
                                                    )}
                                                </div>
                                            </div>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            ))}
                        </Row>
                    ) : (
                        <div className="text-center py-5 text-body-secondary bg-body rounded-4 shadow-sm border border-secondary-subtle">{t('purchase.no_records', 'មិនមានទិន្នន័យការបញ្ជាទិញទេ។ (No records found)')}</div>
                    )}
                </div>

                {totalPages > 1 && (
                    <div className="d-flex justify-content-center pb-4">
                        <Pagination className="mb-0 custom-pagination shadow-sm bg-body rounded-pill p-1 border border-secondary-subtle">
                            <Pagination.Prev disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} className="border-0 rounded-circle" />
                            {renderPaginationItems()}
                            <Pagination.Next disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)} className="border-0 rounded-circle" />
                        </Pagination>
                    </div>
                )}

                {/* FAB FOR MOBILE */}
                <Button 
                    className="position-fixed shadow-lg d-flex align-items-center justify-content-center hover-scale border-0 d-md-none"
                    style={{ bottom: '30px', right: '30px', width: '65px', height: '65px', borderRadius: '50%', backgroundColor: THEME_COLOR, zIndex: 1040 }}
                    onClick={switchToForm}
                >
                    <FaPlus size={24} className="text-white" />
                </Button>

                {/* --- ADD PAYMENT MODAL --- */}
                <Modal show={showPaymentModal} onHide={() => setShowPaymentModal(false)} centered backdrop="static" contentClassName="bg-body text-body theme-transition border-0 shadow-lg rounded-4">
                    <Form onSubmit={handleSubmitPayment}>
                        <Modal.Header closeButton className="border-secondary-subtle px-4 pt-4 pb-3">
                            <Modal.Title className="fw-bolder d-flex align-items-center text-success kh-moul">
                                <div className="bg-success bg-opacity-10 p-2 rounded-circle me-3"><FaMoneyBillWave/></div>
                                {t('purchase.add_payment', 'បន្ថែមប្រាក់ (Add Payment)')}
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body className="px-4 py-4">
                            <div className="bg-body-tertiary border border-secondary-subtle p-4 rounded-4 mb-4 text-center shadow-sm">
                                <small className="text-body-secondary d-block mb-1 fw-bold text-uppercase">{t('purchase.balance_due', 'ប្រាក់នៅខ្វះ (Balance Due)')}</small>
                                <h2 className="text-danger fw-bolder m-0">
                                    ${paymentPurchase ? (paymentPurchase.totalCost - (paymentPurchase.payments?.reduce((s, p) => s + (parseFloat(p.amountPaid || p.amount_paid) || 0), 0) || parseFloat(paymentPurchase.amountPaid || paymentPurchase.amount_paid) || 0)).toFixed(2) : '0.00'}
                                </h2>
                            </div>
                            
                            <div className="custom-input-wrapper mb-4">
                                <Form.Control 
                                    className="custom-form-control fs-5 fw-bold text-success"
                                    required type="number" step="0.01" min="0.01" 
                                    value={payAmount} onChange={e => setPayAmount(e.target.value)} 
                                    placeholder=" " autoFocus 
                                />
                                <label className="custom-floating-label">{t('purchase.amount_to_pay', 'ប្រាក់បង់បន្ថែម (Amount to Pay)')} <span className="text-danger">*</span></label>
                            </div>
                            
                            <Row className="g-3">
                                <Col md={6}>
                                    <div className="custom-input-wrapper">
                                        <Form.Select className="custom-form-control pt-4" value={payMethod} onChange={e => setPayMethod(e.target.value)}>
                                            <option value="Cash">{t('purchase.method_cash', 'សាច់ប្រាក់ (Cash)')}</option>
                                            <option value="ABA">{t('purchase.method_aba', 'ABA Pay')}</option>
                                            <option value="Bank">{t('purchase.method_bank', 'ផ្ទេរប្រាក់ (Bank Transfer)')}</option>
                                        </Form.Select>
                                        <label className="custom-floating-label" style={{top: '14px', fontSize: '0.75rem', fontWeight: '700', color: THEME_COLOR}}>{t('purchase.payment_method', 'វិធីទូទាត់ (Method)')}</label>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="custom-input-wrapper">
                                        <Form.Control className="custom-form-control" type="text" value={payRef} onChange={e => setPayRef(e.target.value)} placeholder=" " />
                                        <label className="custom-floating-label">{t('purchase.payment_ref', 'លេខយោង (Ref / Txn ID)')}</label>
                                    </div>
                                </Col>
                            </Row>
                        </Modal.Body>
                        <Modal.Footer className="border-0 px-4 pb-4 pt-0">
                            <Button variant="outline-secondary" className="rounded-pill px-4 fw-bold" onClick={() => setShowPaymentModal(false)}>{t('common.cancel', 'បោះបង់ (Cancel)')}</Button>
                            <Button type="submit" variant="success" className="rounded-pill px-4 fw-bold shadow-sm hover-lift" disabled={paying}>
                                {paying ? <Spinner size="sm" animation="border" /> : t('purchase.save_payment', 'រក្សាទុកការបង់ប្រាក់')}
                            </Button>
                        </Modal.Footer>
                    </Form>
                </Modal>

                {/* --- UPLOAD MODAL --- */}
                <Modal show={showUploadModal} onHide={() => setShowUploadModal(false)} centered size="sm" contentClassName="bg-body text-body theme-transition border-0 shadow-lg rounded-4">
                    <Modal.Header closeButton className="border-secondary-subtle px-4 pt-4 pb-3">
                        <Modal.Title className="fw-bolder fs-5">{t('purchase.upload_invoice_title', 'បញ្ចូលវិក្កយបត្រ')}</Modal.Title>
                    </Modal.Header>
                    <Form onSubmit={handleSubmitUpload}>
                        <Modal.Body className="text-center p-4">
                             <div className="border border-secondary-subtle rounded-4 p-4 bg-body-tertiary mb-3 border-dashed">
                                <FaFileUpload size={40} className="text-body-secondary mb-3"/>
                                <Form.Control 
                                    type="file" 
                                    accept="image/*,application/pdf" 
                                    onChange={e => setFileToUpload(e.target.files[0])}
                                    className="form-control-sm"
                                />
                             </div>
                             <p className="text-body-secondary small mb-0">{t('purchase.upload_instruction', 'សូមជ្រើសរើសរូបភាព (JPG, PNG) ឬឯកសារ (PDF)។')}</p>
                        </Modal.Body>
                        <Modal.Footer className="border-0 justify-content-center pb-4 pt-0">
                            <Button variant="outline-secondary" className="rounded-pill px-4" onClick={() => setShowUploadModal(false)} disabled={uploading}>{t('common.cancel', 'បោះបង់ (Cancel)')}</Button>
                            <Button type="submit" style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} className="text-white fw-bold px-4 rounded-pill hover-lift" disabled={uploading}>
                                {uploading ? <Spinner size="sm" animation="border" /> : t('common.save', 'រក្សាទុក (Save)')}
                            </Button>
                        </Modal.Footer>
                    </Form>
                </Modal>

                {/* --- DETAILS MODAL --- */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered contentClassName="bg-body text-body theme-transition border-0 shadow-lg rounded-4">
                    <Modal.Header closeButton className="border-secondary-subtle px-4 pt-4 pb-3">
                        <Modal.Title className="fw-bolder d-flex align-items-center kh-moul">
                            <div className="bg-body-tertiary p-2 rounded-circle me-3 border border-secondary-subtle"><FaShoppingBag style={{color: THEME_COLOR}}/></div>
                            {t('purchase.details_title', 'ការបញ្ជាទិញលម្អិត (Details)')}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="px-4">
                        {selectedPurchase && (
                            <div>
                                <Row className="mb-4 g-3">
                                    <Col sm={4}>
                                        <Card className="bg-body-tertiary border-secondary-subtle border-0 h-100 rounded-4">
                                            <Card.Body className="p-3">
                                                <div className="text-body-secondary small fw-bold mb-1">{t('purchase.table_supplier', 'អ្នកផ្គត់ផ្គង់ (Supplier)')}</div>
                                                <div className="fw-bolder text-body">{selectedPurchase.supplier?.supplierName}</div>
                                                <div className="fw-bolder text-body">{selectedPurchase.supplier?.supplierAddress}</div>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col sm={4}>
                                        <Card className="bg-body-tertiary border-secondary-subtle border-0 h-100 rounded-4">
                                            <Card.Body className="p-3 text-center">
                                                <div className="text-body-secondary small fw-bold mb-2">{t('purchase.table_status', 'ស្ថានភាព (Status)')}</div>
                                                <Badge bg={selectedPurchase.status === 'Received' ? 'success' : selectedPurchase.status === 'Cancelled' ? 'danger' : 'warning'} text={selectedPurchase.status === 'Pending' ? 'dark' : 'white'} className="px-2 py-1 rounded-pill fw-medium">
                                                    {selectedPurchase.status}
                                                </Badge>
                                                <Badge bg={selectedPurchase.paymentStatus === 'Paid' ? 'success' : selectedPurchase.paymentStatus === 'Partial' ? 'warning' : 'danger'} className="px-2 py-1 ms-1 rounded-pill fw-medium">
                                                    {selectedPurchase.paymentStatus === 'Paid' ? t('purchase.payment_paid', 'បានបង់') : selectedPurchase.paymentStatus === 'Partial' ? t('purchase.payment_partial', 'បង់ខ្លះ') : t('purchase.payment_unpaid', 'ជំពាក់')}
                                                </Badge>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col sm={4}>
                                        <Card className="bg-body-tertiary border-secondary-subtle border-0 h-100 rounded-4">
                                            <Card.Body className="p-3 text-md-end">
                                                <div className="text-body-secondary small fw-bold mb-1">{t('purchase.table_date', 'កាលបរិច្ឆេទ (Date)')}</div>
                                                <div className="fw-bold text-body mb-0">{new Date(selectedPurchase.purchaseDate).toLocaleString()}</div>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                </Row>

                                <h6 className="fw-bolder mb-3 text-body">{t('purchase.items_list', 'បញ្ជីទំនិញ (Order Items)')}</h6>
                                <Card className="border-secondary-subtle border-0 rounded-4 overflow-hidden mb-4 bg-body shadow-sm">
                                    <div className="table-responsive">
                                        <Table hover size="sm" className="mb-0 text-body align-middle" style={{ minWidth: '450px' }}>
                                            <thead className="bg-body-tertiary text-body-secondary">
                                                <tr>
                                                    <th className="py-2 ps-3 border-0">{t('purchase.item_name', 'ឈ្មោះទំនិញ (Item)')}</th>
                                                    <th className="text-center py-2 border-0">{t('purchase.item_qty', 'ចំនួន (Qty)')}</th>
                                                    <th className="text-center py-2 border-0">{t('purchase.item_unit', 'ឯកតា (Unit)')}</th>
                                                    <th className="text-end py-2 border-0">{t('purchase.item_cost', 'តម្លៃដើម (Cost)')}</th>
                                                    <th className="text-end py-2 pe-3 border-0">{t('purchase.item_total', 'សរុប (Total)')}</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {(selectedPurchase.purchaseDetails || selectedPurchase.items || []).length > 0 ? (
                                                    (selectedPurchase.purchaseDetails || selectedPurchase.items).map((item, idx) => (
                                                        <tr key={idx}>
                                                            <td className="ps-3 py-2 fw-medium">{item.product?.productName || 'Unknown Product'}</td>
                                                            <td className="text-center py-2">{item.quantity}</td>
                                                            <td className="text-center py-2">{item.product?.baseUnit || 'Pcs'}</td>
                                                            <td className="text-end py-2">${item.unitCost?.toFixed(2)}</td>
                                                            <td className="text-end py-2 pe-3 fw-bold">
                                                                ${(item.lineTotal || (item.quantity * item.unitCost))?.toFixed(2)}
                                                            </td>
                                                        </tr>
                                                     ))
                                                ) : (
                                                    <tr><td colSpan="5" className="text-center text-muted py-3">{t('purchase.no_items', 'មិនមានទិន្នន័យទំនិញទេ។')}</td></tr>
                                                )}
                                            </tbody>
                                            <tfoot className="bg-body-tertiary">
                                                <tr>
                                                    <td colSpan="4" className="text-end fw-bolder py-3 border-0 text-body">{t('purchase.grand_total', 'តម្លៃសរុបរួម (Grand Total):')}</td>
                                                    <td className="text-end fw-bolder py-3 pe-3 border-0 fs-5" style={{color: THEME_COLOR}}>${selectedPurchase.totalCost?.toFixed(2)}</td>
                                                </tr>
                                            </tfoot>
                                        </Table>
                                    </div>
                                </Card>

                                {selectedPurchase.payments && selectedPurchase.payments.length > 0 && (
                                    <div>
                                        <h6 className="fw-bolder mb-3 mt-4 text-body">{t('purchase.payment_history', 'ប្រវត្តិបង់ប្រាក់ (Payment History)')}</h6>
                                        <Card className="border-secondary-subtle border-0 rounded-4 overflow-hidden bg-body shadow-sm">
                                            <div className="table-responsive">
                                                <Table hover responsive size="sm" className="mb-0 text-body align-middle">
                                                    <thead className="bg-body-tertiary text-body-secondary">
                                                        <tr>
                                                            <th className="py-2 ps-3 border-0">{t('purchase.table_date', 'កាលបរិច្ឆេទ (Date)')}</th>
                                                            <th className="py-2 border-0">{t('purchase.payment_method', 'វិធីទូទាត់ (Method)')}</th>
                                                            <th className="py-2 border-0">{t('purchase.payment_ref', 'លេខយោង (Reference)')}</th>
                                                            <th className="text-end py-2 pe-3 border-0">{t('purchase.amount_paid', 'ប្រាក់បានបង់ (Amount Paid)')}</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {selectedPurchase.payments.map((p, i) => (
                                                            <tr key={i}>
                                                                <td className="ps-3 py-2 text-body-secondary">{new Date(p.paymentDate || p.payment_date).toLocaleString()}</td>
                                                                <td className="py-2"><Badge bg="secondary" className="fw-normal">{p.paymentMethod || p.payment_method}</Badge></td>
                                                                <td className="text-body-secondary py-2">{p.transactionRef || p.transaction_ref || '-'}</td>
                                                                <td className="text-end fw-bolder text-success py-2 pe-3">+${parseFloat(p.amountPaid || p.amount_paid).toFixed(2)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        </Card>
                                    </div>
                                )}

                                <div className="d-flex flex-wrap justify-content-between align-items-center mt-4 pt-3 border-top border-secondary-subtle gap-3">
                                    <div>
                                        {selectedPurchase.invoiceUrl ? (
                                            <a href={`http://localhost:8080/api/images/${selectedPurchase.invoiceUrl}`} target="_blank" rel="noreferrer" className="btn btn-outline-info btn-sm rounded-pill px-3 fw-bold">
                                                {selectedPurchase.invoiceUrl.toLowerCase().endsWith('.pdf') ? (
                                                    <><FaFileInvoice className="me-1"/> {t('purchase.view_pdf', 'មើលឯកសារ PDF')}</>
                                                ) : (
                                                    <><FaFileInvoice className="me-1"/> {t('purchase.view_image', 'មើលរូបភាពវិក្កយបត្រ')}</>
                                                )}
                                            </a>
                                        ) : (
                                            <Button variant="outline-secondary" size="sm" className="rounded-pill px-3 fw-bold hover-lift" onClick={() => {setShowDetailsModal(false); handleOpenUpload(selectedPurchase.purchaseId);}}>
                                                <FaFileUpload className="me-1"/> {t('purchase.upload_invoice', 'បញ្ចូលឯកសារ')}
                                            </Button>
                                        )}
                                    </div>
                                    <div className="d-flex gap-2">
                                        {selectedPurchase.status === 'Pending' && (
                                            <>
                                                <Button variant="outline-danger" className="rounded-pill fw-bold hover-lift" onClick={() => handleStatusUpdate(selectedPurchase.purchaseId, 'Cancelled')}>
                                                    <FaTimes className="me-1"/> {t('common.cancel', 'បោះបង់ (Cancel)')}
                                                </Button>
                                                <Button variant="success" className="rounded-pill fw-bold shadow-sm hover-lift" onClick={() => handleStatusUpdate(selectedPurchase.purchaseId, 'Received')}>
                                                    <FaCheck className="me-1"/> {t('purchase.mark_received', 'ទទួលបាន (Mark Received)')}
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-secondary-subtle px-4 pb-4 pt-3">
                        <Button variant="outline-secondary" className="rounded-pill px-4 fw-bold" onClick={() => setShowDetailsModal(false)}>{t('common.close', 'បិទ (Close)')}</Button>
                    </Modal.Footer>
                </Modal>

                <style>{`
                    .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                    .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s; }
                    .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(0,0,0,0.08) !important; }
                    .hover-lift-subtle { transition: background-color 0.2s, transform 0.2s; }
                    .hover-lift-subtle:hover { background-color: var(--bs-tertiary-bg); transform: translateY(-1px); }
                    .hover-scale { transition: transform 0.2s, box-shadow 0.2s; }
                    .hover-scale:hover { transform: scale(1.1); box-shadow: 0 15px 25px rgba(102, 204, 102, 0.3) !important; }
                    .theme-transition { transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease; }
                    
                    .custom-bg-theme:hover { filter: brightness(1.1); }
                    .hover-border-theme:focus-within { border-color: ${THEME_COLOR} !important; box-shadow: 0 0 0 0.25rem rgba(102, 204, 102, 0.25); }
                    .hover-bg-tertiary:hover { background-color: var(--bs-tertiary-bg); }
                    .border-dashed { border-style: dashed !important; border-width: 2px !important; }
                    
                    .custom-pagination .page-item.active .page-link { background-color: ${THEME_COLOR}; border-color: ${THEME_COLOR}; border-radius: 50%; width: 35px; height: 35px; display: flex; align-items: center; justify-content: center; color: white;}
                    .custom-pagination .page-item .page-link { border: none; background: transparent; color: var(--bs-body-color); font-weight: 500; border-radius: 50%; width: 35px; height: 35px; display: flex; align-items: center; justify-content: center;}
                    .custom-pagination .page-item .page-link:hover { background-color: var(--bs-secondary-bg); color: ${THEME_COLOR}; }
                    .custom-pagination .page-item.disabled .page-link { background-color: transparent; color: var(--bs-secondary-color); opacity: 0.5; }

                    .custom-input-wrapper { position: relative; width: 100%; }
                    .custom-form-control { height: 58px; padding: 24px 16px 8px; border-radius: 12px; background-color: var(--bs-tertiary-bg) !important; border: 1px solid var(--bs-border-color-translucent) !important; width: 100%; transition: all 0.2s ease; font-size: 1rem; color: var(--bs-body-color) !important; box-shadow: none !important; }
                    .custom-search-input { height: 45px !important; padding: 10px 16px !important; border-radius: 0 12px 12px 0 !important; }
                    .custom-form-control:focus { background-color: var(--bs-body-bg) !important; border-color: ${THEME_COLOR} !important; box-shadow: 0 4px 15px rgba(102,204,102,0.15) !important; }
                    .custom-floating-label { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--bs-secondary-color); pointer-events: none; transition: all 0.2s ease; margin: 0; font-weight: 500; }
                    .custom-form-control:focus ~ .custom-floating-label, .custom-form-control:not(:placeholder-shown) ~ .custom-floating-label { top: 14px; font-size: 0.75rem; font-weight: 700; color: ${THEME_COLOR}; }
                `}</style>
            </Container>
        );
    }

    // --- FORM VIEW ---
    return (
        <Container fluid className="px-0 theme-transition position-relative min-vh-100 pb-5">
            <div className="d-flex align-items-center mb-4 px-3 pt-3">
                <Button variant="link" className="text-decoration-none text-body-secondary p-0 me-3 hover-text-theme transition-all" onClick={() => setView('list')}>
                    <FaArrowLeft size={20}/>
                </Button>
                <h2 className="fw-bolder text-body mb-0 kh-moul fs-3 d-flex align-items-center gap-3">
                    <div className="bg-body-tertiary p-2 rounded-3 border border-secondary-subtle d-none d-md-block">
                        <FaShoppingBag className="text-body-secondary fs-4" />
                    </div>
                    {t('purchase.new_purchase', 'បង្កើតការបញ្ជាទិញ (New Purchase)')}
                </h2>
            </div>

            {loadingForm ? <div className="text-center mt-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></div> : (
                <Form onSubmit={handleSubmit} className="px-3">
                    <Row className="g-4">
                        <Col lg={4}>
                            <Card className="bg-body border-0 shadow-sm rounded-4 mb-4 theme-transition position-sticky" style={{top: '20px'}}>
                                <Card.Body className="p-4">
                                    <h6 className="fw-bolder mb-3 text-body"><FaUserTie className="me-2 text-body-secondary"/>{t('purchase.general_info', 'ព័ត៌មានទូទៅ (General Info)')}</h6>
                                    
                                    <div className="mb-3">
                                        <SupplierSearchInput 
                                            suppliers={suppliers} 
                                            value={supplierId} 
                                            onChange={(id) => setSupplierId(id)}
                                        />
                                    </div>

                                    <div className="custom-input-wrapper mb-3">
                                        <Form.Select className={`custom-form-control pt-4 ${status==='Received'?'text-success fw-bold':''}`} value={status} onChange={e => setStatus(e.target.value)}>
                                            <option value="Pending">{t('purchase.status_pending', 'រង់ចាំ (Pending)')}</option>
                                            <option value="Received">{t('purchase.status_received', 'ទទួលបាន/ចូលស្តុក (Received)')}</option>
                                        </Form.Select>
                                        <label className="custom-floating-label" style={{top: '14px', fontSize: '0.75rem', fontWeight: '700', color: THEME_COLOR}}>{t('purchase.status', 'ស្ថានភាពទំនិញ (Order Status)')}</label>
                                    </div>
                                    
                                    <div className="custom-input-wrapper mb-4">
                                        <Form.Control as="textarea" className="custom-form-control" style={{height: '80px', paddingTop: '28px'}} value={description} onChange={e => setDescription(e.target.value)} placeholder=" "/>
                                        <label className="custom-floating-label" style={{top: '20px'}}>{t('purchase.description', 'បរិយាយ (Description)')}</label>
                                    </div>

                                    <hr className="border-secondary-subtle mb-4"/>
                                    <h6 className="fw-bolder mb-3 text-body"><FaMoneyBillWave className="me-2 text-body-secondary"/>{t('purchase.payment', 'ការទូទាត់ (Payment)')}</h6>

                                    <Row className="g-3 mb-3">
                                        <Col xs={6}>
                                            <div className="custom-input-wrapper">
                                                <Form.Select className="custom-form-control pt-4" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                                                    <option value="Cash">{t('purchase.method_cash', 'សាច់ប្រាក់ (Cash)')}</option>
                                                    <option value="ABA">{t('purchase.method_aba', 'ABA Pay')}</option>
                                                    <option value="Bank">{t('purchase.method_bank', 'ផ្ទេរប្រាក់ (Bank Transfer)')}</option>
                                                </Form.Select>
                                                <label className="custom-floating-label" style={{top: '14px', fontSize: '0.75rem', fontWeight: '700', color: THEME_COLOR}}>{t('purchase.payment_method', 'វិធីទូទាត់ (Method)')}</label>
                                            </div>
                                        </Col>
                                        <Col xs={6}>
                                            <div className="custom-input-wrapper">
                                                <Form.Select className={`custom-form-control pt-4 ${paymentStatus==='Paid'?'text-success fw-bold':'text-danger fw-bold'}`} value={paymentStatus} onChange={e => setPaymentStatus(e.target.value)}>
                                                    <option value="Paid">{t('purchase.payment_paid', 'បានបង់ (Paid)')}</option>
                                                    <option value="Unpaid">{t('purchase.payment_unpaid', 'ជំពាក់ (Unpaid)')}</option>
                                                    <option value="Partial">{t('purchase.payment_partial', 'បង់ខ្លះ (Partial)')}</option>
                                                </Form.Select>
                                                <label className="custom-floating-label" style={{top: '14px', fontSize: '0.75rem', fontWeight: '700', color: THEME_COLOR}}>{t('purchase.table_status', 'ស្ថានភាព (Status)')}</label>
                                            </div>
                                        </Col>
                                    </Row>

                                    <div className="custom-input-wrapper mb-3">
                                        <Form.Control 
                                            className="custom-form-control fw-bold fs-5 text-primary"
                                            type="number" min="0" step="0.01" 
                                            value={amountPaid} onChange={e => setAmountPaid(e.target.value)} 
                                            placeholder=" "
                                        />
                                        <label className="custom-floating-label">{t('purchase.amount_paid', 'ប្រាក់បានបង់រួច / Amount Paid ($)')}</label>
                                    </div>

                                    <div className="mb-4">
                                        <label className="small fw-bold text-body-secondary mb-2 ms-1">{t('purchase.upload_invoice', 'វិក្កយបត្រ (Upload Invoice)')}</label>
                                        <InputGroup className="hover-border-theme transition-all rounded-3 overflow-hidden border border-secondary-subtle">
                                            <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2"><FaFileUpload className="text-body-secondary"/></InputGroup.Text>
                                            <Form.Control type="file" className="border-0 bg-body-tertiary py-2" accept="image/*,application/pdf" onChange={e => setInvoiceFile(e.target.files[0])} />
                                        </InputGroup>
                                    </div>

                                    <div className="bg-body-tertiary border border-secondary-subtle p-3 rounded-4 text-center mb-4">
                                        <small className="text-body-secondary text-uppercase fw-bolder">{t('purchase.balance_due', 'ប្រាក់នៅខ្វះ (Balance Due)')}</small>
                                        <h2 className="fw-bolder m-0 mt-1 text-danger">${balanceDue > 0 ? balanceDue.toFixed(2) : '0.00'}</h2>
                                    </div>

                                    <Button type="submit" size="lg" style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} className="w-100 rounded-pill fw-bold border-0 text-white shadow-sm hover-lift kh-moul" disabled={submitting}>
                                        {submitting ? <Spinner size="sm" animation="border" /> : <><FaSave className="me-2"/> {t('purchase.confirm_order', 'បញ្ជាក់ការកុម្ម៉ង់ (Confirm)')}</>}
                                    </Button>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={8}>
                            <Card className="bg-body border-0 shadow-sm rounded-4 theme-transition" style={{minHeight: '600px'}}>
                                <Card.Body className="p-0">
                                    <div className="d-flex justify-content-between align-items-center p-4 border-bottom border-secondary-subtle">
                                        <h6 className="fw-bolder mb-0 text-body d-flex align-items-center"><FaBoxOpen className="me-2 text-body-secondary"/>{t('purchase.items_list', 'បញ្ជីទំនិញ (Items)')}</h6>
                                        <Button variant="outline-success" size="sm" className="rounded-pill px-3 fw-bold border-secondary-subtle hover-lift" onClick={addItem}>
                                            <FaPlus className="me-1"/> {t('purchase.add_row', 'បន្ថែមជួរ (Add Row)')}
                                        </Button>
                                    </div>
                                    
                                    <div className="table-responsive">
                                        <Table className="align-middle mb-0 text-body border-0" style={{ minWidth: '850px', overflow: 'visible' }}>
                                            <thead className="bg-body-tertiary text-body-secondary small text-uppercase">
                                                <tr>
                                                    <th className="border-0 ps-4 py-3 fw-bold" style={{ minWidth: '280px' }}>{t('purchase.item_name', 'ឈ្មោះទំនិញ (Product)')}</th>
                                                    <th className="border-0 fw-bold" style={{ minWidth: '120px' }}>{t('purchase.item_qty', 'ចំនួន (Qty)')}</th>
                                                    <th className="border-0 fw-bold" style={{ minWidth: '150px' }}>{t('purchase.item_cost', 'តម្លៃដើម (Cost $)')}</th>
                                                    <th className="border-0 text-end fw-bold pe-3" style={{ minWidth: '120px' }}>{t('purchase.item_total', 'សរុប (Total)')}</th>
                                                    <th className="border-0 text-center pe-4" style={{ minWidth: '60px' }}></th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {items.map((item, index) => (
                                                    <tr key={index} className="border-bottom border-secondary-subtle">
                                                        <td className="ps-4 py-3">
                                                            <ProductSearchInput 
                                                                products={products}
                                                                value={item.productId}
                                                                onChange={(newId) => updateItem(index, 'productId', newId)}
                                                            />
                                                        </td>
                                                        <td>
                                                            <Form.Control type="number" min="1" value={item.quantity} onChange={e => updateItem(index, 'quantity', e.target.value)} className="bg-body-tertiary border-secondary-subtle shadow-none text-body fw-bold text-center rounded-3 py-2"/>
                                                        </td>
                                                        <td>
                                                            <InputGroup className="border border-secondary-subtle rounded-3 overflow-hidden">
                                                                <InputGroup.Text className="bg-body-tertiary border-0 text-body-secondary px-2">$</InputGroup.Text>
                                                                <Form.Control type="number" step="0.01" value={item.unitCost} onChange={e => updateItem(index, 'unitCost', e.target.value)} className="bg-body-tertiary border-0 shadow-none text-body fw-bold px-1 py-2"/>
                                                            </InputGroup>
                                                        </td>
                                                        <td className="text-end fw-bolder fs-5 pe-3">${item.lineTotal.toFixed(2)}</td>
                                                        <td className="text-center pe-4">
                                                            {items.length > 1 && (
                                                                <Button variant="outline-danger" size="sm" className="rounded-circle border-0 bg-danger-subtle text-danger hover-scale d-flex align-items-center justify-content-center mx-auto" style={{width: '35px', height: '35px'}} onClick={() => removeItem(index)}>
                                                                    <FaTrash/>
                                                                </Button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                            <tfoot className="bg-body-tertiary">
                                                <tr>
                                                    <td colSpan="3" className="text-end text-body-secondary fw-bold border-0 py-4">{t('purchase.grand_total', 'សរុបទាំងអស់ (GRAND TOTAL):')}</td>
                                                    <td className="text-end fs-4 fw-bolder border-0 py-4 pe-3" style={{color: THEME_COLOR}}>${grandTotal.toFixed(2)}</td>
                                                    <td className="border-0 pe-4"></td>
                                                </tr>
                                            </tfoot>
                                        </Table>
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Form>
            )}
            
            <style>{`
                .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s; }
                .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(0,0,0,0.08) !important; }
                .hover-scale { transition: transform 0.2s, box-shadow 0.2s; }
                .hover-scale:hover { transform: scale(1.1); box-shadow: 0 15px 25px rgba(102, 204, 102, 0.3) !important; }
                .theme-transition { transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease; }
                
                .custom-bg-theme:hover { filter: brightness(1.1); }
                .hover-border-theme:focus-within { border-color: ${THEME_COLOR} !important; box-shadow: 0 0 0 0.25rem rgba(102, 204, 102, 0.25); }
                .hover-bg-tertiary:hover { background-color: var(--bs-tertiary-bg); }

                .custom-input-wrapper { position: relative; width: 100%; }
                .custom-form-control { height: 58px; padding: 24px 16px 8px; border-radius: 12px; background-color: var(--bs-tertiary-bg) !important; border: 1px solid var(--bs-border-color-translucent) !important; width: 100%; transition: all 0.2s ease; font-size: 1rem; color: var(--bs-body-color) !important; box-shadow: none !important; }
                .custom-search-input { height: 45px !important; padding: 10px 16px !important; border-radius: 0 12px 12px 0 !important; }
                .custom-form-control:focus { background-color: var(--bs-body-bg) !important; border-color: ${THEME_COLOR} !important; box-shadow: 0 4px 15px rgba(102,204,102,0.15) !important; }
                .custom-floating-label { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--bs-secondary-color); pointer-events: none; transition: all 0.2s ease; margin: 0; font-weight: 500; }
                .custom-form-control:focus ~ .custom-floating-label, .custom-form-control:not(:placeholder-shown) ~ .custom-floating-label { top: 14px; font-size: 0.75rem; font-weight: 700; color: ${THEME_COLOR}; }
            `}</style>
        </Container>
    );
};

export default PurchaseOrder;