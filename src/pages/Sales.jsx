import { useState, useEffect, useRef } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { salesService } from '../api/salesService'; 
import { productService } from '../api/productService';
import { Container, Table, Button, Card, Row, Col, Form, InputGroup, Spinner, Badge, Pagination, Modal } from 'react-bootstrap';
import { FaArrowLeft, FaSave, FaPlus, FaTrash, FaSearch, FaFilter, FaSortAmountDown, FaShoppingCart, FaUser, FaMoneyBillWave, FaEye, FaPrint, FaBoxOpen, FaReceipt, FaPhone } from 'react-icons/fa';
import InvoiceModal from './InvoiceModal';

// ==========================================
// 1. HELPER COMPONENT: CUSTOMER SEARCH
// ==========================================
const CustomerSearchInput = ({ customers, value, onChange }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showList, setShowList] = useState(false);
    const wrapperRef = useRef(null);
    const { t } = useTranslation();

    useEffect(() => {
        const selected = customers.find(c => c.customerId === value);
        setSearchTerm(selected ? selected.customerName : '');
    }, [value, customers]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setShowList(false);
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const filteredCustomers = customers.filter(c => 
        c.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.phone?.includes(searchTerm)
    );

    return (
        <div ref={wrapperRef} className="position-relative">
            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2"><FaUser className="text-body-secondary"/></InputGroup.Text>
                <Form.Control
                    id="customerSearch" name="customerSearch" // FIX: Autofill Warning
                    type="text"
                    className="border-0 bg-body-tertiary text-body shadow-none py-2 px-2"
                    placeholder={t('sales.select_customer', 'ជ្រើសរើសអតិថិជន (Customer)')}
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
            
            {showList && (searchTerm || customers.length > 0) && (
                <div className="position-absolute w-100 bg-body border border-secondary-subtle shadow-lg rounded-4 start-0 mt-2 overflow-hidden" style={{ zIndex: 1050, maxHeight: '250px', overflowY: 'auto' }}>
                    {filteredCustomers.length > 0 ? (
                        filteredCustomers.map(c => (
                            <div 
                                key={c.customerId} 
                                className="p-3 border-bottom border-secondary-subtle hover-bg-tertiary transition-all"
                                style={{cursor:'pointer'}}
                                onMouseDown={(e) => { 
                                    e.preventDefault(); 
                                    setSearchTerm(c.customerName);
                                    onChange(c.customerId); 
                                    setShowList(false);
                                }}
                            >
                                <div className="fw-bold text-body fs-6">{c.customerName}</div>
                                <div className="text-body-secondary small mt-1"><FaPhone className="me-1" size={10}/> {c.phone || 'N/A'}</div>
                            </div>
                        ))
                    ) : (
                        <div className="p-4 text-body-secondary small text-center">No results</div>
                    )}
                </div>
            )}
        </div>
    );
};

// ==========================================
// 2. HELPER COMPONENT: PRODUCT SEARCH
// ==========================================
const ProductSearchInput = ({ products, value, onChange, index }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showList, setShowList] = useState(false);
    const wrapperRef = useRef(null);
    const { t } = useTranslation();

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
                    id={`productSearch-${index}`} name={`productSearch-${index}`} // FIX: Autofill Warning
                    type="text"
                    className={`border-0 bg-body-tertiary text-body shadow-none py-2 px-2 ${!value && searchTerm ? "is-invalid" : ""}`}
                    placeholder="Type product..."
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
                                        ${p.product.unitPrice.toFixed(2)}
                                    </div>
                                </div>
                                <div className="d-flex flex-wrap justify-content-between align-items-center ps-2 gap-2">
                                    <div className="text-body-secondary" style={{ fontSize: '0.85rem' }}>
                                        {t('sales.stock', 'ស្តុក')}: <span className={p.quantity <= 0 ? "text-danger fw-bolder" : "text-body fw-bolder"}>{p.quantity} {p.product.baseUnit}</span>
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
                        <div className="p-4 text-body-secondary small text-center">No results</div>
                    )}
                </div>
            )}
        </div>
    );
};

// ==========================================
// 3. MAIN COMPONENT: SALES
// ==========================================
const Sales = () => {
    const navigate = useNavigate();
    const { THEME_COLOR } = useOutletContext();
    const branchId = localStorage.getItem('selectedBranchId');
    const { t } = useTranslation();

    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const [view, setView] = useState('list'); 
    
    // DATA STATE
    const [sales, setSales] = useState([]);
    const [customers, setCustomers] = useState([]); 
    const [loadingList, setLoadingList] = useState(false);

    // FILTERS
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState(''); 
    const [filterCustomer, setFilterCustomer] = useState(''); 
    const [sortBy, setSortBy] = useState('dateNewest');

    // PAGINATION
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    // MODALS
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedSale, setSelectedSale] = useState(null);
    const [createdSale, setCreatedSale] = useState(null);
    const [showInvoice, setShowInvoice] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentSale, setPaymentSale] = useState(null);
    const [payAmount, setPayAmount] = useState('');
    const [payMethod, setPayMethod] = useState('Cash');
    const [payRef, setPayRef] = useState('');
    const [paying, setPaying] = useState(false);

    // POS STATE
    const [products, setProducts] = useState([]);
    const [loadingForm, setLoadingForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [customerId, setCustomerId] = useState('');
    const [paymentStatus, setPaymentStatus] = useState('Paid');
    const [amountPaid, setAmountPaid] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('Cash');
    const [overallDiscount, setOverallDiscount] = useState(0);
    const [items, setItems] = useState([{ productId: '', quantity: 1, unitPrice: 0, retailPrice: 0, wholesalePrice: 0, priceType: 'Retail', discount: 0, lineTotal: 0 }]);

    useEffect(() => {
        loadSalesAndCustomers();
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [branchId]);

    const loadSalesAndCustomers = async () => {
        setLoadingList(true);
        try {
            console.log("1. Fetching sales for branchId:", branchId);
            
            const [salesData, custData] = await Promise.all([
                salesService.getAll(branchId),
                salesService.getCustomers() 
            ]);
            
            // 👇 THIS IS WHAT WE NEED TO SEE:
            console.log("🛑 2. RAW SALES DATA FROM API:", salesData);
            
            let actualSalesArray = [];
            if (Array.isArray(salesData)) actualSalesArray = salesData;
            else if (salesData?.data && Array.isArray(salesData.data)) actualSalesArray = salesData.data;
            else if (salesData?.data?.content && Array.isArray(salesData.data.content)) actualSalesArray = salesData.data.content;
            else if (salesData?.content && Array.isArray(salesData.content)) actualSalesArray = salesData.content;
            else if (salesData?.result && Array.isArray(salesData.result)) actualSalesArray = salesData.result;
            
            console.log("✅ 3. EXTRACTED ARRAY:", actualSalesArray);
            
            setSales(actualSalesArray);
            
            const actualCustArray = Array.isArray(custData) ? custData : (custData?.data?.content || custData?.content || custData?.data || []);
            setCustomers(actualCustArray);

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
            setProducts(Array.isArray(prodData) ? prodData : (prodData?.data || []));
        } catch (err) { alert("Failed to load products."); }
        finally { setLoadingForm(false); }
    };

    const getProcessedData = () => {
        let data = [...sales];

        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            data = data.filter(s => 
                s.customer?.customerName?.toLowerCase().includes(lower) || 
                (s.invoiceId || s.orderId)?.toLowerCase().includes(lower)
            );
        }
        if (filterStatus) data = data.filter(s => s.paymentStatus === filterStatus);
        if (filterCustomer) data = data.filter(s => s.customer?.customerId === filterCustomer);

        data.sort((a, b) => {
            if (sortBy === 'dateNewest') return new Date(b.orderDate) - new Date(a.orderDate);
            if (sortBy === 'dateOldest') return new Date(a.orderDate) - new Date(b.orderDate);
            if (sortBy === 'amountHigh') return (b.totalAmount || b.grandTotal || 0) - (a.totalAmount || a.grandTotal || 0);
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

    const switchToForm = () => {
        setView('form');
        loadDependencies();
        resetForm();
    };

    const resetForm = () => {
        setCustomerId('');
        setPaymentStatus('Paid');
        setAmountPaid('');
        setPaymentMethod('Cash');
        setOverallDiscount(0);
        setItems([{ productId: '', quantity: 1, unitPrice: 0, retailPrice: 0, wholesalePrice: 0, priceType: 'Retail', discount: 0, lineTotal: 0 }]);
    };

    const handleViewDetails = (sale) => {
        setSelectedSale(sale);
        setShowDetailsModal(true);
    };

    const handleOpenPayment = (sale) => {
        const invoicePayments = sale.invoice?.payments || [];
        const totalPaidSoFar = invoicePayments.length > 0 
            ? invoicePayments.reduce((sum, p) => sum + (parseFloat(p.amount_paid || p.amountPaid) || 0), 0)
            : (parseFloat(sale.amount_paid || sale.amountPaid) || 0);
        
        const balance = (sale.totalAmount || sale.grandTotal || 0) - totalPaidSoFar;

        setPaymentSale(sale);
        setPayAmount(balance > 0 ? balance.toFixed(2) : '');
        setPayMethod('Cash');
        setPayRef('');
        setShowPaymentModal(true);
    };

    const handleSubmitPayment = async (e) => {
        e.preventDefault();
        const targetId = paymentSale?.invoice?.invoiceId || paymentSale?.orderId;
        if (!targetId) return alert("Invoice/Order not found!");
        if (!window.confirm("Are you sure you want to save this payment?")) return;

        setPaying(true);
        try {
            await salesService.addPayment(targetId, {
                amountToPay: parseFloat(payAmount),
                paymentMethod: payMethod,
                transactionRef: payRef
            });
            setShowPaymentModal(false);
            loadSalesAndCustomers(); 
        } catch (err) {
            alert("Failed to add payment.");
        } finally {
            setPaying(false);
        }
    };

    const updateItem = (index, field, value) => {
        const newItems = [...items];
        newItems[index][field] = value;

        if (field === 'productId') {
            const prod = products.find(p => p.product.productId === value);
            if (prod) {
                newItems[index].retailPrice = prod.product.unitPrice;
                newItems[index].wholesalePrice = prod.product.wholesalePrice || prod.product.unitPrice; 
                newItems[index].unitPrice = prod.product.unitPrice; 
                newItems[index].priceType = 'Retail';
                if (newItems[index].quantity >= prod.product.conversionRate && prod.product.conversionRate > 1) {
                    newItems[index].priceType = 'Wholesale';
                    newItems[index].unitPrice = newItems[index].wholesalePrice;
                }
            }
        }

        if (field === 'quantity') {
            const prod = products.find(p => p.product.productId === newItems[index].productId);
            const qty = parseFloat(value) || 0;
            if (prod && prod.product.conversionRate > 1) {
                if (qty >= prod.product.conversionRate) {
                    newItems[index].priceType = 'Wholesale';
                    newItems[index].unitPrice = newItems[index].wholesalePrice;
                } else {
                    newItems[index].priceType = 'Retail';
                    newItems[index].unitPrice = newItems[index].retailPrice;
                }
            }
        }

        const qty = parseFloat(newItems[index].quantity) || 0;
        const price = parseFloat(newItems[index].unitPrice) || 0;
        const disc = parseFloat(newItems[index].discount) || 0;
        newItems[index].lineTotal = (qty * price) - disc;

        setItems(newItems);
    };

    const addItem = () => setItems([...items, { productId: '', quantity: 1, unitPrice: 0, retailPrice: 0, wholesalePrice: 0, priceType: 'Retail', discount: 0, lineTotal: 0 }]);
    const removeItem = (idx) => setItems(items.filter((_, i) => i !== idx));

    const itemsTotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const finalTotal = itemsTotal - overallDiscount;
    const changeAmount = (parseFloat(amountPaid) || 0) - finalTotal;

    const handleSubmitSale = async (e) => {
        e.preventDefault();
        if (items.some(i => !i.productId || i.quantity <= 0)) return alert("Check items!");
        if (!window.confirm("Complete this sale?")) return;

        setSubmitting(true);
        try {
            const saleData = {
                branchId,
                customerId: customerId || null,
                status: "Completed",
                paymentStatus,
                discountAmount: overallDiscount,
                createdBy: "Admin", 
                amountPaid: parseFloat(amountPaid) || 0,
                paymentMethod,
                items: items.map(i => ({
                    productId: i.productId,
                    quantity: parseInt(i.quantity),
                    unitPrice: parseFloat(i.unitPrice),
                    discount: parseFloat(i.discount)
                }))
            };

            const response = await salesService.create(saleData);
            setCreatedSale(response?.data || response); 
            setShowInvoice(true);
            
            setView('list');
            resetForm();
            loadSalesAndCustomers(); 
        } catch (err) {
            alert("❌ Sale Failed. Check inventory.");
        } finally {
            setSubmitting(false);
        }
    };

    // ==========================================
    // RENDER: LIST VIEW
    // ==========================================
    if (view === 'list') {
        return (
            <Container fluid className="px-0 theme-transition position-relative min-vh-100">
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                    <div>
                        <Button variant="link" className="text-decoration-none text-body-secondary p-0 mb-1 hover-text-theme transition-all" onClick={() => navigate('/dashboard')}>
                            <FaArrowLeft className="me-2"/> {t('common.back_to_dashboard', 'ត្រលប់ក្រោយ')}
                        </Button>
                        <h2 className="fw-bolder text-body mb-0 kh-moul fs-3 fs-md-2 d-flex align-items-center gap-3">
                            <div className="bg-body-tertiary p-2 rounded-3 border border-secondary-subtle d-none d-md-block">
                                <FaReceipt className="text-body-secondary fs-4" />
                            </div>
                            {t('sales.history_title', 'ប្រវត្តិការលក់')}
                        </h2>
                    </div>
                    <Button 
                        style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} 
                        className="px-4 py-2 fw-bold shadow-sm rounded-pill text-white d-none d-md-flex align-items-center hover-lift custom-bg-theme" 
                        onClick={switchToForm}
                    >
                        <FaShoppingCart className="me-2"/> {t('sales.new_pos', 'លក់ថ្មី (POS)')}
                    </Button>
                </div>

                <Card className="bg-body border-0 shadow-sm rounded-4 mb-4 p-2 p-md-3 theme-transition">
                    <Row className="g-3 align-items-center m-0">
                        <Col xs={12} sm={6} md={3} className="px-2">
                            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                                <InputGroup.Text className="bg-body-tertiary border-0 ps-4 pe-2"><FaSearch className="text-body-secondary"/></InputGroup.Text>
                                <Form.Control 
                                    id="searchFilter" name="searchFilter"
                                    className="border-0 bg-body-tertiary text-body shadow-none py-2 px-2" 
                                    placeholder={t('sales.search_placeholder', 'ស្វែងរក ID...')} 
                                    value={searchTerm} 
                                    onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }} 
                                />
                            </InputGroup>
                        </Col>
                        <Col xs={12} sm={6} md={3} className="px-2">
                            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2 d-none d-sm-flex"><FaUser className="text-body-secondary"/></InputGroup.Text>
                                <Form.Select id="customerFilter" name="customerFilter" className="shadow-none border-0 bg-body-tertiary text-body py-2 px-2" value={filterCustomer} onChange={e => { setFilterCustomer(e.target.value); setCurrentPage(1); }}>
                                    <option value="">{t('sales.all_customers', 'គ្រប់អតិថិជន')}</option>
                                    {customers.map(c => <option key={c.customerId} value={c.customerId}>{c.customerName}</option>)}
                                </Form.Select>
                            </InputGroup>
                        </Col>
                        <Col xs={12} sm={6} md={2} className="px-2">
                            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2 d-none d-sm-flex"><FaFilter className="text-body-secondary"/></InputGroup.Text>
                                <Form.Select id="statusFilter" name="statusFilter" className="shadow-none border-0 bg-body-tertiary text-body py-2 px-2" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setCurrentPage(1); }}>
                                    <option value="">{t('sales.all_statuses', 'ស្ថានភាពទាំងអស់')}</option>
                                    <option value="Paid">{t('sales.status_paid', 'បានបង់')}</option>
                                    <option value="Partial">{t('sales.status_partial', 'បង់ខ្លះ')}</option>
                                    <option value="Unpaid">{t('sales.status_unpaid', 'ជំពាក់')}</option>
                                </Form.Select>
                            </InputGroup>
                        </Col>
                        <Col xs={12} sm={6} md={2} className="px-2">
                            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2 d-none d-sm-flex"><FaSortAmountDown className="text-body-secondary"/></InputGroup.Text>
                                <Form.Select id="sortFilter" name="sortFilter" className="shadow-none border-0 bg-body-tertiary text-body py-2 px-2" value={sortBy} onChange={e => setSortBy(e.target.value)}>
                                    <option value="dateNewest">{t('sales.sort_newest', 'ថ្មី->ចាស់')}</option>
                                    <option value="dateOldest">{t('sales.sort_oldest', 'ចាស់->ថ្មី')}</option>
                                    <option value="amountHigh">{t('sales.sort_high_amount', 'តម្លៃខ្ពស់')}</option>
                                </Form.Select>
                            </InputGroup>
                        </Col>
                        <Col xs={12} md={2} className="text-start text-md-end px-2 mt-3 mt-md-0">
                            <Badge bg="secondary" className="px-3 py-2 rounded-pill fw-medium fs-6 bg-opacity-10 text-body border border-secondary-subtle w-100">
                                {t('common.total', 'សរុប')}: <span className="fw-bolder" style={{color: THEME_COLOR}}>{processedData.length}</span>
                            </Badge>
                        </Col>
                    </Row>
                </Card>
                
                <div className="d-none d-md-block">
                    <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden mb-4 theme-transition">
                        <Table hover responsive className="align-middle mb-0 text-body custom-table">
                            <thead className="bg-body-tertiary text-body-secondary text-uppercase x-small border-bottom border-secondary-subtle">
                                <tr>
                                    <th className="ps-4 py-3 border-0 fw-bold">{t('sales.table_date', 'កាលបរិច្ឆេទ')}</th>
                                    <th className="border-0 fw-bold">{t('sales.table_customer', 'អតិថិជន')}</th>
                                    <th className="border-0 fw-bold">{t('sales.table_total', 'តម្លៃសរុប')}</th>
                                    <th className="border-0 fw-bold">{t('sales.table_payment_status', 'ការបង់ប្រាក់')}</th>
                                    <th className="border-0 fw-bold">{t('sales.table_status', 'ស្ថានភាព')}</th>
                                    <th className="text-center border-0 fw-bold pe-4">{t('sales.table_action', 'សកម្មភាព')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loadingList ? (
                                    <tr><td colSpan="6" className="text-center py-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></td></tr>
                                ) : currentData.length > 0 ? (
                                    currentData.map((s, idx) => (
                                        <tr key={s.orderId || s.invoiceId || idx} className="hover-lift-subtle transition-all">
                                            <td className="ps-4 py-3 text-body-secondary fw-medium">{new Date(s.orderDate).toLocaleString()}</td>
                                            <td>
                                                <div className="d-flex align-items-center">
                                                    <div className="bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3 text-primary flex-shrink-0" style={{width: '35px', height: '35px'}}>
                                                        <FaUser size={14} />
                                                    </div>
                                                    <span className="fw-bold text-body fs-6">{s.customer?.customerName || t('sales.general_customer', 'អតិថិជនទូទៅ')}</span>
                                                </div>
                                            </td>
                                            <td className="fw-bolder fs-6" style={{color: THEME_COLOR}}>${parseFloat(s.totalAmount || s.grandTotal || 0).toFixed(2)}</td>
                                            <td>
                                                <Badge bg={s.paymentStatus === 'Paid' ? 'success' : s.paymentStatus === 'Partial' ? 'warning' : 'danger'} text={s.paymentStatus === 'Partial' ? 'dark' : 'white'} className="px-3 py-2 rounded-pill fw-medium">
                                                    {t(`sales.status_${s.paymentStatus?.toLowerCase()}`, s.paymentStatus)}
                                                </Badge>
                                            </td>
                                            <td><Badge bg="light" text="dark" className="border border-secondary-subtle px-2 py-1 text-body-secondary">{s.status}</Badge></td>
                                            <td className="text-center pe-4">
                                                <div className="d-flex justify-content-center gap-2">
                                                    {s.paymentStatus !== 'Paid' && (
                                                        <Button variant="outline-success" size="sm" className="rounded-circle shadow-sm hover-lift d-flex align-items-center justify-content-center bg-body" style={{width: '38px', height: '38px'}} onClick={() => handleOpenPayment(s)} title={t('sales.add_payment', 'ទូទាត់ប្រាក់')}>
                                                            <FaMoneyBillWave/>
                                                        </Button>
                                                    )}
                                                    <Button variant="outline-primary" size="sm" className="rounded-circle shadow-sm border-secondary-subtle hover-lift d-flex align-items-center justify-content-center bg-body" style={{width: '38px', height: '38px'}} onClick={() => handleViewDetails(s)} title={t('sales.view_details', 'មើលលម្អិត')}>
                                                        <FaEye/>
                                                    </Button>
                                                    <Button variant="outline-secondary" size="sm" className="rounded-circle shadow-sm border-secondary-subtle hover-lift d-flex align-items-center justify-content-center bg-body" style={{width: '38px', height: '38px'}} onClick={() => {setCreatedSale(s); setShowInvoice(true);}} title={t('sales.print_invoice', 'បោះពុម្ព')}>
                                                        <FaPrint className="text-body-secondary"/>
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan="6" className="text-center py-5 text-body-secondary">{t('sales.no_sales', 'មិនមានទិន្នន័យការលក់ទេ។')}</td></tr>
                                )}
                            </tbody>
                        </Table>
                    </Card>
                </div>

                <div className="d-md-none mb-5 pb-5">
                    {loadingList ? (
                        <div className="text-center py-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></div>
                    ) : currentData.length > 0 ? (
                        <Row className="g-3">
                            {currentData.map((s, idx) => (
                                <Col xs={12} key={s.orderId || s.invoiceId || idx}>
                                    <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden h-100 theme-transition position-relative">
                                        <div className="position-absolute top-0 start-0 h-100" style={{ width: '4px', backgroundColor: s.paymentStatus === 'Paid' ? '#66cc66' : s.paymentStatus === 'Partial' ? '#ffc107' : '#dc3545' }}></div>
                                        <Card.Body className="p-3 ps-4" onClick={() => handleViewDetails(s)}>
                                            <div className="d-flex justify-content-between align-items-start mb-2">
                                                <div>
                                                    <div className="fw-bolder text-body fs-6">{s.customer?.customerName || t('sales.general_customer', 'អតិថិជនទូទៅ')}</div>
                                                    <div className="text-body-secondary small"><FaReceipt className="me-1"/> {s.orderId || s.invoice?.invoiceId || 'N/A'}</div>
                                                </div>
                                                <Badge bg={s.paymentStatus === 'Paid' ? 'success' : s.paymentStatus === 'Partial' ? 'warning' : 'danger'} text={s.paymentStatus === 'Partial' ? 'dark' : 'white'} className="px-2 py-1 rounded-pill fw-medium">
                                                    {t(`sales.status_${s.paymentStatus?.toLowerCase()}`, s.paymentStatus)}
                                                </Badge>
                                            </div>
                                            <div className="text-body-secondary small mb-3">{new Date(s.orderDate).toLocaleString()}</div>
                                            <div className="d-flex justify-content-between align-items-end">
                                                <div className="fw-bolder fs-4" style={{color: THEME_COLOR}}>${parseFloat(s.totalAmount || s.grandTotal || 0).toFixed(2)}</div>
                                                <div className="d-flex gap-2">
                                                    {s.paymentStatus !== 'Paid' && (
                                                        <Button variant="outline-success" size="sm" className="rounded-circle shadow-sm bg-body" style={{width:'38px', height:'38px'}} onClick={(e) => { e.stopPropagation(); handleOpenPayment(s); }}><FaMoneyBillWave/></Button>
                                                    )}
                                                    <Button variant="outline-secondary" size="sm" className="rounded-circle shadow-sm bg-body border-secondary-subtle" style={{width:'38px', height:'38px'}} onClick={(e) => { e.stopPropagation(); setCreatedSale(s); setShowInvoice(true); }}><FaPrint className="text-body-secondary"/></Button>
                                                </div>
                                            </div>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            ))}
                        </Row>
                    ) : (
                        <div className="text-center py-5 text-body-secondary bg-body rounded-4 shadow-sm border border-secondary-subtle">{t('sales.no_sales', 'មិនមានទិន្នន័យ។')}</div>
                    )}
                </div>

                {totalPages > 1 && (
                    <div className="d-flex justify-content-center pb-4">
                        <Pagination className="mb-0 custom-pagination shadow-sm bg-body rounded-pill p-2 border border-secondary-subtle gap-2 align-items-center">
                            <Pagination.Prev disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} />
                            {renderPaginationItems()}
                            <Pagination.Next disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)} />
                        </Pagination>
                    </div>
                )}

                <Button 
                    className="position-fixed shadow-lg d-flex align-items-center justify-content-center hover-scale border-0 d-md-none"
                    style={{ bottom: '30px', right: '30px', width: '65px', height: '65px', borderRadius: '50%', backgroundColor: THEME_COLOR, zIndex: 1040 }}
                    onClick={switchToForm}
                >
                    <FaShoppingCart size={24} className="text-white" />
                </Button>

                {/* DETAILS MODAL */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered contentClassName="bg-body text-body theme-transition border-0 shadow-lg rounded-4">
                    <Modal.Header closeButton className="border-secondary-subtle px-4 pt-4 pb-3">
                        <Modal.Title className="fw-bolder d-flex align-items-center kh-moul">
                            <div className="bg-body-tertiary p-2 rounded-circle me-3 border border-secondary-subtle"><FaReceipt style={{color: THEME_COLOR}}/></div>
                            {t('sales.details_title', 'ព័ត៌មានលម្អិត')}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="px-4">
                        {selectedSale && (
                            <div>
                                <Row className="mb-4 g-3">
                                    <Col sm={6}>
                                        <Card className="bg-body-tertiary border-secondary-subtle border-0 h-100 rounded-4">
                                            <Card.Body className="p-3">
                                                <div className="text-body-secondary small fw-bold mb-1">ID</div>
                                                <div className="fw-medium text-body mb-2">{selectedSale.orderId || selectedSale.invoiceId || selectedSale.invoice?.invoiceId || 'N/A'}</div>
                                                <div className="text-body-secondary small fw-bold mb-1">{t('sales.table_customer')}</div>
                                                <div className="fw-bolder text-body">{selectedSale.customer?.customerName || t('sales.general_customer')}</div>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col sm={6}>
                                        <Card className="bg-body-tertiary border-secondary-subtle border-0 h-100 rounded-4">
                                            <Card.Body className="p-3">
                                                <div className="text-body-secondary small fw-bold mb-1">{t('sales.table_date')}</div>
                                                <div className="fw-medium text-body mb-2">{new Date(selectedSale.orderDate).toLocaleString()}</div>
                                                <div className="text-body-secondary small fw-bold mb-1">{t('sales.table_status')}</div>
                                                <Badge bg={selectedSale.paymentStatus === 'Paid' ? 'success' : selectedSale.paymentStatus === 'Partial' ? 'warning' : 'danger'} text={selectedSale.paymentStatus === 'Partial' ? 'dark' : 'white'} className="px-2 py-1 rounded-pill">{selectedSale.paymentStatus}</Badge>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                </Row>
                                
                                <h6 className="fw-bolder mb-3 text-body">{t('sales.details_items', 'បញ្ជីមុខទំនិញ')}</h6>
                                <Card className="border-secondary-subtle border-0 rounded-4 overflow-hidden mb-4 bg-body shadow-sm">
                                    <div className="table-responsive">
                                        <Table hover responsive size="sm" className="mb-0 text-body align-middle">
                                            <thead className="bg-body-tertiary text-body-secondary">
                                                <tr>
                                                    <th className="py-2 ps-3 border-0">{t('sales.item_name', 'ឈ្មោះទំនិញ')}</th>
                                                    <th className="text-center py-2 border-0">{t('sales.item_unit', 'ឯកតា')}</th>
                                                    <th className="text-center py-2 border-0">{t('sales.item_qty', 'ចំនួន')}</th>
                                                    <th className="text-end py-2 border-0">{t('sales.item_price', 'តម្លៃ')}</th>
                                                    <th className="text-end py-2 pe-3 border-0">{t('sales.item_subtotal', 'សរុប')}</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {selectedSale.orderDetails?.map((d, i) => (
                                                    <tr key={i}>
                                                        <td className="ps-3 py-2 fw-medium">{d.product?.productName}</td>
                                                        <td className="text-center py-2 text-body-secondary">{d.product?.baseUnit}</td>
                                                        <td className="text-center py-2">{d.quantity}</td>
                                                        <td className="text-end py-2">${parseFloat(d.priceAtSale || d.unitPrice || 0).toFixed(2)}</td>
                                                        <td className="text-end py-2 pe-3 fw-bold">${parseFloat(d.subtotal || 0).toFixed(2)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                            <tfoot className="bg-body-tertiary">
                                                <tr>
                                                    <td colSpan="4" className="text-end fw-bolder py-3 border-0 text-body">{t('sales.grand_total', 'សរុបរួម')}:</td>
                                                    <td className="text-end fw-bolder py-3 pe-3 border-0 fs-5" style={{color: THEME_COLOR}}>${parseFloat(selectedSale.totalAmount || selectedSale.grandTotal || 0).toFixed(2)}</td>
                                                </tr>
                                            </tfoot>
                                        </Table>
                                    </div>
                                </Card>

                                {selectedSale.invoice?.payments && selectedSale.invoice.payments.length > 0 && (
                                    <div>
                                        <h6 className="fw-bolder mb-3 text-body">{t('sales.payment_history', 'ប្រវត្តិបង់ប្រាក់')}</h6>
                                        <Card className="border-secondary-subtle border-0 rounded-4 overflow-hidden bg-body shadow-sm">
                                            <Table hover responsive size="sm" className="mb-0 text-body align-middle">
                                                <thead className="bg-body-tertiary text-body-secondary">
                                                    <tr>
                                                        <th className="py-2 ps-3 border-0">{t('sales.table_date')}</th>
                                                        <th className="py-2 border-0">{t('sales.payment_method', 'វិធីទូទាត់')}</th>
                                                        <th className="py-2 border-0">{t('sales.payment_ref', 'លេខយោង')}</th>
                                                        <th className="text-end py-2 pe-3 border-0">{t('sales.amount_paid', 'ប្រាក់បានបង់')}</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {selectedSale.invoice.payments.map((p, i) => (
                                                        <tr key={i}>
                                                            <td className="ps-3 py-2 text-body-secondary">{new Date(p.paymentDate || p.payment_date).toLocaleString()}</td>
                                                            <td className="py-2"><Badge bg="secondary" className="fw-normal">{p.paymentMethod || p.payment_method}</Badge></td>
                                                            <td className="text-body-secondary py-2">{p.transactionRef || p.transaction_ref || '-'}</td>
                                                            <td className="text-end fw-bolder text-success py-2 pe-3">+${parseFloat(p.amountPaid || p.amount_paid).toFixed(2)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </Card>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-secondary-subtle px-4 pb-4 pt-3">
                        <Button variant="outline-secondary" className="rounded-pill px-4 fw-bold" onClick={() => setShowDetailsModal(false)}>{t('common.close', 'បិទ')}</Button>
                        <Button variant="dark" className="rounded-pill px-4 fw-bold hover-lift" onClick={() => {setShowDetailsModal(false); setCreatedSale(selectedSale); setShowInvoice(true);}}><FaPrint className="me-2"/> {t('sales.print_invoice', 'បោះពុម្ពវិក្កយបត្រ')}</Button>
                    </Modal.Footer>
                </Modal>

                {/* PAYMENT MODAL */}
                <Modal show={showPaymentModal} onHide={() => setShowPaymentModal(false)} centered backdrop="static" contentClassName="bg-body text-body theme-transition border-0 shadow-lg rounded-4">
                    <Form onSubmit={handleSubmitPayment}>
                        <Modal.Header closeButton className="border-secondary-subtle px-4 pt-4 pb-3">
                            <Modal.Title className="fw-bolder d-flex align-items-center text-success kh-moul">
                                <div className="bg-success bg-opacity-10 p-2 rounded-circle me-3"><FaMoneyBillWave/></div>
                                {t('sales.add_payment', 'ទូទាត់ប្រាក់')}
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body className="px-4 py-4">
                            <div className="bg-body-tertiary border border-secondary-subtle p-4 rounded-4 mb-4 text-center shadow-sm">
                                <small className="text-body-secondary d-block mb-1 fw-bold text-uppercase">{t('sales.balance_due', 'ប្រាក់នៅខ្វះ')}</small>
                                <h2 className="text-danger fw-bolder m-0">
                                    ${paymentSale ? (parseFloat(paymentSale.totalAmount || paymentSale.grandTotal || 0) - (paymentSale.invoice?.payments?.reduce((s, p) => s + (parseFloat(p.amountPaid || p.amount_paid) || 0), 0) || parseFloat(paymentSale.amountPaid || paymentSale.amount_paid) || 0)).toFixed(2) : '0.00'}
                                </h2>
                            </div>
                            
                            <div className="custom-input-wrapper mb-4">
                                <Form.Control 
                                    id="payAmount" name="payAmount"
                                    className="custom-form-control fs-5 fw-bold text-success"
                                    required 
                                    type="number" step="0.01" min="0.01" 
                                    value={payAmount} onChange={e => setPayAmount(e.target.value)} 
                                    placeholder=" " autoFocus 
                                />
                                <label className="custom-floating-label">{t('sales.amount_to_pay', 'ប្រាក់បង់បន្ថែម')} <span className="text-danger">*</span></label>
                            </div>
                            
                            <Row className="g-3">
                                <Col md={6}>
                                    <div className="custom-input-wrapper">
                                        <Form.Select id="payMethod" name="payMethod" className="custom-form-control pt-4" value={payMethod} onChange={e => setPayMethod(e.target.value)}>
                                            <option value="Cash">{t('sales.method_cash', 'សាច់ប្រាក់')}</option>
                                            <option value="ABA">{t('sales.method_aba', 'ABA Pay')}</option>
                                            <option value="Bank">{t('sales.method_bank', 'ផ្ទេរប្រាក់')}</option>
                                        </Form.Select>
                                        <label className="custom-floating-label" style={{top: '14px', fontSize: '0.75rem', fontWeight: '700', color: THEME_COLOR}}>{t('sales.payment_method', 'វិធីទូទាត់')}</label>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="custom-input-wrapper">
                                        <Form.Control id="payRef" name="payRef" className="custom-form-control" type="text" value={payRef} onChange={e => setPayRef(e.target.value)} placeholder=" " />
                                        <label className="custom-floating-label">{t('sales.payment_ref', 'លេខយោង')}</label>
                                    </div>
                                </Col>
                            </Row>
                        </Modal.Body>
                        <Modal.Footer className="border-0 px-4 pb-4 pt-0">
                            <Button variant="outline-secondary" className="rounded-pill px-4 fw-bold" onClick={() => setShowPaymentModal(false)}>{t('common.cancel', 'បោះបង់')}</Button>
                            <Button type="submit" variant="success" className="rounded-pill px-4 fw-bold shadow-sm hover-lift" disabled={paying}>
                                {paying ? <Spinner size="sm" animation="border" /> : t('sales.save_payment', 'រក្សាទុកការបង់ប្រាក់')}
                            </Button>
                        </Modal.Footer>
                    </Form>
                </Modal>

                <InvoiceModal show={showInvoice} onHide={() => setShowInvoice(false)} sale={createdSale} />
            </Container>
        );
    }

    // ==========================================
    // RENDER: FORM VIEW (POS)
    // ==========================================
    return (
        <Container fluid className="px-0 theme-transition position-relative min-vh-100 pb-5">
            <div className="d-flex align-items-center mb-4 px-3 pt-3">
                <Button variant="link" className="text-decoration-none text-body-secondary p-0 me-3 hover-text-theme transition-all" onClick={() => setView('list')}>
                    <FaArrowLeft size={20}/>
                </Button>
                <h2 className="fw-bolder text-body mb-0 kh-moul fs-3 d-flex align-items-center gap-3">
                    <div className="bg-body-tertiary p-2 rounded-3 border border-secondary-subtle d-none d-md-block">
                        <FaShoppingCart className="text-body-secondary fs-4" />
                    </div>
                    {t('sales.new_pos', 'លក់ថ្មី (POS)')}
                </h2>
            </div>

            {loadingForm ? <div className="text-center mt-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></div> : (
                <Form onSubmit={handleSubmitSale} className="px-3">
                    <Row className="g-4">
                        <Col lg={4}>
                            <Card className="bg-body border-0 shadow-sm rounded-4 mb-4 theme-transition position-sticky" style={{top: '20px'}}>
                                <Card.Body className="p-4">
                                    <h6 className="fw-bolder mb-3 text-body"><FaUser className="me-2 text-body-secondary"/>{t('sales.customer_info', 'ព័ត៌មានអតិថិជន')}</h6>
                                    <div className="mb-4">
                                        <CustomerSearchInput 
                                            customers={customers} 
                                            value={customerId} 
                                            onChange={(id) => setCustomerId(id)}
                                        />
                                    </div>

                                    <hr className="border-secondary-subtle mb-4"/>
                                    
                                    <h6 className="fw-bolder mb-3 text-body"><FaMoneyBillWave className="me-2 text-body-secondary"/>{t('sales.payment', 'ការទូទាត់')}</h6>
                                    
                                    <Row className="g-3 mb-3">
                                        <Col xs={6}>
                                            <div className="custom-input-wrapper">
                                                <Form.Select id="formPaymentMethod" name="formPaymentMethod" className="custom-form-control pt-4" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                                                    <option value="Cash">{t('sales.method_cash', 'សាច់ប្រាក់')}</option>
                                                    <option value="ABA">{t('sales.method_aba', 'ABA Pay')}</option>
                                                    <option value="Bank">{t('sales.method_bank', 'ផ្ទេរប្រាក់')}</option>
                                                </Form.Select>
                                                <label className="custom-floating-label" style={{top: '14px', fontSize: '0.75rem', fontWeight: '700', color: THEME_COLOR}}>{t('sales.payment_method', 'វិធីទូទាត់')}</label>
                                            </div>
                                        </Col>
                                        <Col xs={6}>
                                            <div className="custom-input-wrapper">
                                                <Form.Select id="formPaymentStatus" name="formPaymentStatus" className={`custom-form-control pt-4 ${paymentStatus==='Paid'?'text-success fw-bold':'text-danger fw-bold'}`} value={paymentStatus} onChange={e => setPaymentStatus(e.target.value)}>
                                                    <option value="Paid">{t('sales.status_paid', 'បានបង់')}</option>
                                                    <option value="Unpaid">{t('sales.status_unpaid', 'ជំពាក់')}</option>
                                                    <option value="Partial">{t('sales.status_partial', 'បង់ខ្លះ')}</option>
                                                </Form.Select>
                                                <label className="custom-floating-label" style={{top: '14px', fontSize: '0.75rem', fontWeight: '700', color: THEME_COLOR}}>{t('sales.table_status', 'ស្ថានភាព')}</label>
                                            </div>
                                        </Col>
                                    </Row>
                                    
                                    <div className="custom-input-wrapper mb-3">
                                        <Form.Control 
                                            id="formAmountPaid" name="formAmountPaid"
                                            className="custom-form-control fw-bold fs-5 text-primary"
                                            type="number" min="0" step="0.01" 
                                            value={amountPaid} onChange={e => setAmountPaid(e.target.value)} 
                                            placeholder=" "
                                        />
                                        <label className="custom-floating-label">{t('sales.amount_paid_label', 'ប្រាក់ទទួលបាន ($)')}</label>
                                    </div>
                                    
                                    <div className="custom-input-wrapper mb-4">
                                        <Form.Control 
                                            id="formDiscount" name="formDiscount"
                                            className="custom-form-control fw-bold text-danger"
                                            type="number" min="0" step="0.01" 
                                            value={overallDiscount || ''} 
                                            onChange={e => setOverallDiscount(parseFloat(e.target.value)||0)} 
                                            placeholder=" "
                                        />
                                        <label className="custom-floating-label">{t('sales.discount_label', 'បញ្ចុះតម្លៃ ($)')}</label>
                                    </div>

                                    <div className="bg-body-tertiary border border-secondary-subtle p-3 rounded-4 text-center mb-4">
                                        <small className="text-body-secondary text-uppercase fw-bolder">{t('sales.grand_total', 'សរុបរួម')}</small>
                                        <h2 className="fw-bolder m-0 mt-1" style={{color: THEME_COLOR}}>${finalTotal.toFixed(2)}</h2>
                                        {changeAmount > 0 && (
                                            <div className="mt-2 pt-2 border-top border-secondary-subtle d-flex justify-content-between px-3">
                                                <small className="text-body-secondary fw-bold">{t('sales.change', 'ប្រាក់អាប់')}: </small>
                                                <span className="fw-bolder text-body">${changeAmount.toFixed(2)}</span>
                                            </div>
                                        )}
                                    </div>

                                    <Button type="submit" size="lg" style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} className="w-100 rounded-pill fw-bold border-0 text-white shadow-sm hover-lift kh-moul" disabled={submitting}>
                                        {submitting ? <Spinner size="sm" animation="border" /> : <><FaSave className="me-2"/> {t('sales.complete_sale', 'បញ្ជាក់ការលក់')}</>}
                                    </Button>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={8}>
                            <Card className="bg-body border-0 shadow-sm rounded-4 theme-transition" style={{minHeight: '600px'}}>
                                <Card.Body className="p-0">
                                    <div className="d-flex justify-content-between align-items-center p-4 border-bottom border-secondary-subtle">
                                        <h6 className="fw-bolder mb-0 text-body d-flex align-items-center"><FaBoxOpen className="me-2 text-body-secondary"/>{t('sales.items_list', 'បញ្ជីមុខទំនិញ')}</h6>
                                        <Button variant="outline-success" size="sm" className="rounded-pill px-3 fw-bold border-secondary-subtle hover-lift" onClick={addItem}>
                                            <FaPlus className="me-1"/> {t('common.add_row', 'បន្ថែមជួរ')}
                                        </Button>
                                    </div>
                                    
                                    <div className="table-responsive">
                                        <Table className="align-middle mb-0 text-body border-0" style={{ minWidth: '850px' }}>
                                            <thead className="bg-body-tertiary text-body-secondary small text-uppercase">
                                                <tr>
                                                    <th className="border-0 ps-4 py-3 fw-bold" style={{ minWidth: '280px' }}>{t('sales.item_name', 'ឈ្មោះទំនិញ')}</th>
                                                    <th className="border-0 fw-bold text-center" style={{ minWidth: '100px' }}>{t('sales.item_unit', 'ឯកតា')}</th>
                                                    <th className="border-0 fw-bold" style={{ minWidth: '100px' }}>{t('sales.item_qty', 'ចំនួន')}</th>
                                                    <th className="border-0 fw-bold" style={{ minWidth: '130px' }}>{t('sales.item_price', 'តម្លៃ')}</th>
                                                    <th className="border-0 fw-bold" style={{ minWidth: '120px' }}>{t('sales.item_discount', 'បញ្ចុះ')}</th>
                                                    <th className="border-0 text-end fw-bold pe-3" style={{ minWidth: '110px' }}>{t('sales.item_subtotal', 'សរុប')}</th>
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
                                                                index={index}
                                                                onChange={(id) => updateItem(index, 'productId', id)}
                                                            />
                                                            {item.productId && (() => {
                                                                const prod = products.find(p => p.product.productId === item.productId);
                                                                return prod ? (
                                                                    <div className="mt-2 d-flex flex-wrap gap-2 align-items-center">
                                                                        <Badge bg={item.priceType === 'Wholesale' ? 'warning' : 'info'} text={item.priceType === 'Wholesale' ? 'dark' : 'white'} className="px-2 py-1 rounded-pill fw-medium" style={{fontSize: '0.7rem'}}>
                                                                            {item.priceType === 'Wholesale' ? t('sales.wholesale', 'បោះដុំ') : t('sales.retail', 'លក់រាយ')}
                                                                        </Badge>
                                                                        <span className="text-body-secondary fw-medium" style={{fontSize: '0.75rem'}}>
                                                                            {t('sales.stock', 'ស្តុក')}: <strong className={prod.quantity <= 0 ? "text-danger" : "text-body"}>{prod.quantity}</strong>
                                                                        </span>
                                                                    </div>
                                                                ) : null;
                                                            })()}
                                                        </td>
                                                        <td className="text-center fw-medium text-body-secondary">
                                                            {item.productId && (() => {
                                                                const prod = products.find(p => p.product.productId === item.productId);
                                                                return prod ? prod.product.baseUnit : '-';
                                                            })()}
                                                        </td>
                                                        <td>
                                                            <Form.Control id={`qty-${index}`} name={`qty-${index}`} type="number" min="1" value={item.quantity} onChange={e => updateItem(index, 'quantity', e.target.value)} className="bg-body-tertiary border-secondary-subtle shadow-none text-body fw-bold text-center rounded-3 py-2"/>
                                                        </td>
                                                        <td>
                                                            <InputGroup className="border border-secondary-subtle rounded-3 overflow-hidden">
                                                                <InputGroup.Text className="bg-body-tertiary border-0 text-body-secondary px-2">$</InputGroup.Text>
                                                                <Form.Control id={`price-${index}`} name={`price-${index}`} type="number" step="0.01" value={item.unitPrice} onChange={e => updateItem(index, 'unitPrice', e.target.value)} className="bg-body-tertiary border-0 shadow-none text-body fw-bold px-1 py-2"/>
                                                            </InputGroup>
                                                        </td>
                                                        <td>
                                                            <InputGroup className="border border-secondary-subtle rounded-3 overflow-hidden">
                                                                <InputGroup.Text className="bg-body-tertiary border-0 text-danger px-2">$</InputGroup.Text>
                                                                <Form.Control id={`disc-${index}`} name={`disc-${index}`} type="number" step="0.01" value={item.discount || ''} onChange={e => updateItem(index, 'discount', e.target.value)} placeholder="0.00" className="bg-body-tertiary border-0 shadow-none text-danger fw-bold px-1 py-2"/>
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
                                                    <td colSpan="5" className="text-end text-body-secondary fw-bold border-0 py-4">{t('sales.total_items', 'សរុបរួម')}:</td>
                                                    <td className="text-end fs-4 fw-bolder border-0 py-4 pe-3" style={{color: THEME_COLOR}}>${itemsTotal.toFixed(2)}</td>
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
            <InvoiceModal show={showInvoice} onHide={() => setShowInvoice(false)} sale={createdSale} />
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
                
                /* Custom Pagination */
                .custom-pagination .page-item.active .page-link { background-color: var(--bs-primary); border-color: var(--bs-primary); border-radius: 50% !important; width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; color: white;}
                .custom-pagination .page-item .page-link { border: none !important; background: transparent; color: var(--bs-body-color); font-weight: 500; border-radius: 50% !important; width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; transition: all 0.2s;}
                .custom-pagination .page-item .page-link:hover { background-color: var(--bs-secondary-bg); transform: scale(1.1); }
                .custom-pagination .page-item.disabled .page-link { background-color: transparent; color: var(--bs-secondary-color); opacity: 0.5; }
                .custom-pagination .page-link:focus { box-shadow: none !important; }
                
                /* Floating Labels */
                .custom-input-wrapper { position: relative; width: 100%; }
                .custom-form-control { height: 58px; padding: 24px 16px 8px; border-radius: 12px; background-color: var(--bs-tertiary-bg) !important; border: 1px solid var(--bs-border-color-translucent) !important; width: 100%; transition: all 0.2s ease; font-size: 1rem; color: var(--bs-body-color) !important; box-shadow: none !important; }
                .custom-form-control:focus { background-color: var(--bs-body-bg) !important; border-color: ${THEME_COLOR} !important; box-shadow: 0 4px 15px rgba(102,204,102,0.15) !important; }
                .custom-floating-label { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--bs-secondary-color); pointer-events: none; transition: all 0.2s ease; margin: 0; font-weight: 500; }
                .custom-form-control:focus ~ .custom-floating-label, .custom-form-control:not(:placeholder-shown) ~ .custom-floating-label { top: 14px; font-size: 0.75rem; font-weight: 700; color: ${THEME_COLOR}; }
            `}</style>
        </Container>
    );
};

export default Sales;