import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { productService } from '../api/productService';
import { Container, Table, Button, Modal, Form, Spinner, Alert, Badge, Card, Row, Col, InputGroup, Image, Pagination } from 'react-bootstrap';
import { FaBoxOpen, FaPlus, FaMinus, FaSearch, FaArrowLeft, FaFilter, FaSortAmountDown, FaCamera, FaEdit, FaTrash, FaCheckCircle, FaExclamationCircle, FaTimesCircle, FaBoxes, FaProductHunt } from 'react-icons/fa';

const Products = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const THEME_COLOR = "#66cc66"; 
    
    // --- Context & Role-Based Access Control (RBAC) ---
    const branchId = localStorage.getItem('selectedBranchId');
    const branchName = localStorage.getItem('selectedBranchName');
    const companyId = localStorage.getItem('selectedCompanyId');
    
    const userRole = localStorage.getItem('userRole') || 'STAFF'; 
    const isAdmin = userRole.toUpperCase() === 'ADMIN';

    // --- Data State ---
    const [inventory, setInventory] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // --- Filter & Sort State ---
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('');
    const [sortBy, setSortBy] = useState('name'); 
    
    // --- Pagination State ---
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 7;

    // --- Modal States ---
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editingId, setEditingId] = useState(null); 
    const [editingInventoryId, setEditingInventoryId] = useState(null); 
    const [imagePreview, setImagePreview] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [productForm, setProductForm] = useState({
        productName: '', categoryId: '', companyId: companyId,
        baseUnit: 'Pcs', purchaseUnit: 'Box', conversionRate: 1, 
        costPrice: 0, wholesalePrice: 0, unitPrice: 0, productImageUrl: '', reorderLevel: 10 
    });

    // --- Stock Modal (Handles both Add & Deduct) ---
    const [showStockModal, setShowStockModal] = useState(false);
    const [stockMode, setStockMode] = useState('ADD'); 
    const [selectedItem, setSelectedItem] = useState(null);
    const [stockQuantity, setStockQuantity] = useState(0);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!branchId || !companyId) {
            navigate('/dashboard');
            return;
        }
        loadData();
    }, [branchId, companyId, navigate]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [invData, catData] = await Promise.all([
                productService.getBranchInventory(branchId),
                productService.getCategories(companyId) 
            ]);
            setInventory(invData);
            setCategories(catData);
        } catch (err) {
            setError(t('products.empty_state'));
        } finally {
            setLoading(false);
        }
    };

    const getProcessedData = () => {
        let data = [...inventory];
        if (searchTerm) data = data.filter(item => item.product.productName.toLowerCase().includes(searchTerm.toLowerCase()));
        if (filterCategory) data = data.filter(item => item.product.category?.categoryId === filterCategory);
        data.sort((a, b) => {
            if (sortBy === 'name') return a.product.productName.localeCompare(b.product.productName);
            if (sortBy === 'priceHigh') return b.product.unitPrice - a.product.unitPrice;
            if (sortBy === 'priceLow') return a.product.unitPrice - b.product.unitPrice;
            if (sortBy === 'stockLow') return a.quantity - b.quantity;
            return 0;
        });
        return data;
    };

    const processedData = getProcessedData();
    const totalPages = Math.ceil(processedData.length / itemsPerPage);
    const currentData = processedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    // FIX: Staff can now open the Create form
    const handleOpenCreate = () => {
        setIsEditMode(false);
        setEditingId(null);
        setEditingInventoryId(null);
        setProductForm({
            productName: '', categoryId: '', companyId: companyId,
            baseUnit: 'Pcs', purchaseUnit: 'Box', conversionRate: 1,
            costPrice: 0, wholesalePrice: 0, unitPrice: 0, productImageUrl: '', reorderLevel: 10
        });
        setImageFile(null);
        setImagePreview(null);
        setShowCreateModal(true);
    };

    // FIX: Staff can now open the Edit form
    const handleOpenEdit = (item) => {
        setIsEditMode(true);
        setEditingId(item.product.productId);
        setEditingInventoryId(item.inventoryId);
        setProductForm({
            productName: item.product.productName,
            categoryId: item.product.category?.categoryId || '',
            companyId: companyId,
            baseUnit: item.product.baseUnit,
            purchaseUnit: item.product.purchaseUnit,
            conversionRate: item.product.conversionRate,
            costPrice: item.product.costPrice || 0,
            wholesalePrice: item.product.wholesalePrice || 0,
            unitPrice: item.product.unitPrice || 0,
            productImageUrl: item.product.productImageUrl,
            reorderLevel: item.reorderLevel || 10 
        });
        setImagePreview(item.product.productImageUrl || null);
        setImageFile(null); 
        setShowCreateModal(true);
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleSubmitProduct = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            let imageUrl = productForm.productImageUrl;
            if (imageFile) {
                try { imageUrl = await productService.uploadImage(imageFile); } 
                catch (err) { console.warn("Image upload failed"); }
            }
            const payload = { ...productForm, productImageUrl: imageUrl };
            if (isEditMode) {
                await productService.updateProduct(editingId, payload);
                await productService.updateReorderLevel(editingInventoryId, productForm.reorderLevel);
            } else {
                const createdProduct = await productService.createProduct(payload);
                await productService.addStock(branchId, createdProduct.productId, 0);
            }
            setShowCreateModal(false);
            loadData();
        } catch (err) { alert("Operation failed."); } 
        finally { setSubmitting(false); }
    };

    // FIX: Staff can now delete products
    const handleDelete = async (id) => {
        if (window.confirm("Are you sure? This will delete the product entirely!")) {
            try { await productService.deleteProduct(id); loadData(); } 
            catch (err) { alert("Failed to delete product."); }
        }
    };

    // FIX: Only Admin can open the Stock adjustment modal
    const openStockModal = (item, mode) => {
        if (!isAdmin) return;
        setSelectedItem(item);
        setStockMode(mode);
        setStockQuantity(0);
        setShowStockModal(true);
    };

    const handleStockSubmit = async (e) => {
        e.preventDefault();
        if (!selectedItem) return;
        setSubmitting(true);
        try {
            if (stockMode === 'ADD') {
                await productService.addStock(branchId, selectedItem.product.productId, parseInt(stockQuantity));
            } else {
                await productService.deductStock(branchId, selectedItem.product.productId, parseInt(stockQuantity));
            }
            setShowStockModal(false);
            loadData();
        } catch (err) { 
            alert(err.response?.data || "Failed to update stock."); 
        } finally { 
            setSubmitting(false); 
        }
    };

    const getStatusBadge = (qty, reorderLevel) => {
        if (qty === 0) return <Badge bg="danger"><FaTimesCircle className="me-1"/> {t('products.status_out')}</Badge>;
        if (qty <= reorderLevel) return <Badge bg="warning" text="dark"><FaExclamationCircle className="me-1"/> {t('products.status_low')}</Badge>;
        return <Badge style={{backgroundColor: THEME_COLOR}}><FaCheckCircle className="me-1"/> {t('products.status_avail')}</Badge>;
    };

    if (loading) return <div className="text-center mt-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></div>;

    return (
        <Container fluid className="px-0 theme-transition">
            {/* HEADER */}
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                <div>
                    <Button variant="link" className="text-decoration-none text-body-secondary p-0 mb-1" onClick={() => navigate('/dashboard')}>
                        <FaArrowLeft className="me-1"/> {t('products.back_to_home')}
                    </Button>
                    <h2 className="fw-bold text-body mb-0 kh-moul fs-3 fs-md-2">
                        {branchName} <span className="text-body-secondary fs-5 fw-normal d-block d-md-inline">/ {t('products.title_inventory')}</span>
                    </h2>
                </div>
                {/* Everyone can Add New Products */}
                <Button style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} className="px-4 py-2 fw-bold shadow-sm rounded-pill text-white w-md-auto hover-lift" onClick={handleOpenCreate}>
                    <FaPlus className="me-2"/> {t('products.btn_add_new')}
                </Button>
            </div>

            {error && <Alert variant="danger" className="border-0 shadow-sm rounded-4">{error}</Alert>}

            {/* FILTER BAR */}
            <Card className="bg-body border-0 shadow-sm rounded-4 mb-4 p-3 theme-transition">
                <Row className="g-3 align-items-center">
                    <Col xs={12} md={4}>
                        <InputGroup>
                            <InputGroup.Text className="bg-body-tertiary border-0 ps-3"><FaSearch className="text-body-secondary"/></InputGroup.Text>
                            <Form.Control className="border-0 bg-body-tertiary text-body shadow-none" placeholder={t('products.search_placeholder')} value={searchTerm} onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }} />
                        </InputGroup>
                    </Col>
                    <Col xs={6} md={3}>
                        <InputGroup>
                            <InputGroup.Text className="bg-body-tertiary border-0 d-none d-sm-flex"><FaFilter className="text-body-secondary"/></InputGroup.Text>
                            <Form.Select className="shadow-none border-0 bg-body-tertiary text-body" value={filterCategory} onChange={e => { setFilterCategory(e.target.value); setCurrentPage(1); }}>
                                <option value="">{t('products.filter_all')}</option>
                                {categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}
                            </Form.Select>
                        </InputGroup>
                    </Col>
                    <Col xs={6} md={3}>
                        <InputGroup>
                            <InputGroup.Text className="bg-body-tertiary border-0 d-none d-sm-flex"><FaSortAmountDown className="text-body-secondary"/></InputGroup.Text>
                            <Form.Select className="shadow-none border-0 bg-body-tertiary text-body" value={sortBy} onChange={e => setSortBy(e.target.value)}>
                                <option value="name">{t('products.sort_az')}</option>
                                <option value="priceHigh">{t('products.sort_price_high')}</option>
                                <option value="priceLow">{t('products.sort_price_low')}</option>
                                <option value="stockLow">{t('products.sort_stock_low')}</option>
                            </Form.Select>
                        </InputGroup>
                    </Col>
                    <Col xs={12} md={2} className="text-start text-md-end mt-2 mt-md-0">
                        <Badge bg="secondary" className="px-3 py-2 rounded-pill fw-normal w-100 w-md-auto">{t('products.total')}: {processedData.length}</Badge>
                    </Col>
                </Row>
            </Card>

            {/* --- DESKTOP VIEW: DATA TABLE --- */}
            <div className="d-none d-md-block">
                <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden mb-4 theme-transition">
                    <Table hover responsive className="align-middle mb-0 text-body">
                        <thead className="bg-body-tertiary text-body-secondary text-uppercase x-small">
                            <tr>
                                <th className="ps-4 py-3 min-w-200">{t('products.th_info')}</th>
                                <th>{t('products.th_category')}</th>
                                <th className="text-center">{t('products.th_stock')}</th>
                                <th className="text-center">{t('products.th_unit')}</th>
                                <th className="text-center">{t('products.th_status')}</th>
                                <th className="text-end">{t('products.th_cost')}</th>
                                <th className="text-end">{t('products.th_retail')}</th>
                                <th className="text-center">{t('products.th_actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentData.length > 0 ? (
                                currentData.map(item => (
                                    <tr key={item.inventoryId}>
                                        <td className="ps-4">
                                            <div className="d-flex align-items-center" style={{ minWidth: '200px' }}>
                                                {item.product.productImageUrl ? (
                                                    <Image src={item.product.productImageUrl} rounded className="me-3 border border-secondary-subtle flex-shrink-0" width="45" height="45" style={{objectFit:'cover'}} />
                                                ) : (
                                                    <div className="bg-body-tertiary rounded-3 me-3 d-flex align-items-center justify-content-center border border-secondary-subtle flex-shrink-0" style={{width:'45px', height:'45px'}}><FaBoxes className="text-body-secondary opacity-50"/></div>
                                                )}
                                                <div>
                                                    <div className="fw-bold text-body text-wrap">{item.product.productName}</div>
                                                    <div className="text-body-secondary x-small">
                                                        {item.product.conversionRate > 1 ? `1 ${item.product.purchaseUnit} = ${item.product.conversionRate} ${item.product.baseUnit}` : item.product.baseUnit}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td><Badge className="bg-body-secondary text-body border border-secondary-subtle fw-normal text-wrap">{item.product.category?.categoryName || 'N/A'}</Badge></td>
                                        <td className="text-center"><span className="fw-bolder fs-6 text-body">{item.quantity}</span></td>
                                        <td className="text-center text-body-secondary small">{item.product.baseUnit}</td>
                                        <td className="text-center" style={{ minWidth: '110px' }}>{getStatusBadge(item.quantity, item.reorderLevel || 10)}</td>
                                        <td className="text-end text-body-secondary">${item.product.costPrice?.toFixed(2) || '0.00'}</td>
                                        <td className="text-end fw-bold" style={{color: THEME_COLOR}}>${item.product.unitPrice?.toFixed(2) || '0.00'}</td>
                                        <td className="text-center">
                                            <div className="d-flex justify-content-center gap-1" style={{ minWidth: '130px' }}>
                                                
                                                {/* RBAC: ONLY ADMIN SEES ADD/DEDUCT STOCK */}
                                                {isAdmin && (
                                                    <>
                                                        <Button style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR,width: '32px', height: '32px'}} size="sm" className="rounded-circle shadow-sm text-white hover-lift" onClick={() => openStockModal(item, 'ADD')} title="Add Stock">
                                                            <FaPlus/>
                                                        </Button>
                                                        <Button variant="warning" size="sm" className="rounded-circle shadow-sm text-dark hover-lift" style={{width: '32px', height: '32px'}} onClick={() => openStockModal(item, 'DEDUCT')} title="Deduct Stock">
                                                            <FaMinus/>
                                                        </Button>
                                                    </>
                                                )}
                                                
                                                {/* EVERYONE SEES EDIT & DELETE */}
                                                <Button variant="outline-secondary" size="sm" className="rounded-circle hover-lift border-secondary-subtle" style={{width: '32px', height: '32px'}} onClick={() => handleOpenEdit(item)} title="Edit Product">
                                                    <FaEdit style={{color: THEME_COLOR}}/>
                                                </Button>
                                                <Button variant="outline-danger" size="sm" className="rounded-circle hover-lift border-secondary-subtle" style={{width: '32px', height: '32px'}} onClick={() => handleDelete(item.product.productId)} title="Delete Product">
                                                    <FaTrash/>
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan="8" className="text-center py-5 text-body-secondary">{t('products.empty_state')}</td></tr>
                            )}
                        </tbody>
                    </Table>
                </Card>
            </div>

            {/* --- MOBILE VIEW: PRODUCT CARDS --- */}
            <div className="d-md-none mb-4">
                {currentData.length > 0 ? (
                    <Row className="g-3">
                        {currentData.map(item => (
                            <Col xs={12} key={item.inventoryId}>
                                <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden h-100 theme-transition">
                                    <Card.Body className="p-3">
                                        <div className="d-flex align-items-center mb-3">
                                            {item.product.productImageUrl ? (
                                                <Image src={item.product.productImageUrl} rounded className="me-3 border border-secondary-subtle flex-shrink-0" width="55" height="55" style={{objectFit:'cover'}} />
                                            ) : (
                                                <div className="bg-body-tertiary rounded-3 me-3 d-flex align-items-center justify-content-center border border-secondary-subtle flex-shrink-0" style={{width:'55px', height:'55px'}}><FaBoxes className="text-body-secondary opacity-50" size={24}/></div>
                                            )}
                                            <div className="flex-grow-1 overflow-hidden">
                                                <div className="fw-bold text-body text-truncate fs-6 mb-1">{item.product.productName}</div>
                                                <div className="d-flex justify-content-between align-items-center">
                                                    <Badge className="bg-body-secondary text-body border border-secondary-subtle fw-normal text-truncate" style={{maxWidth: '120px'}}>{item.product.category?.categoryName || 'N/A'}</Badge>
                                                    {getStatusBadge(item.quantity, item.reorderLevel || 10)}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-body-tertiary rounded-3 p-3 mb-3 border border-secondary-subtle">
                                            <Row className="g-2 text-center">
                                                <Col xs={4} className="border-end border-secondary-subtle">
                                                    <div className="text-body-secondary small" style={{fontSize: '0.7rem', textTransform: 'uppercase'}}>{t('products.th_stock')}</div>
                                                    <div className="fw-bolder fs-5 text-body">{item.quantity} <span className="fs-6 fw-normal text-body-secondary">{item.product.baseUnit}</span></div>
                                                </Col>
                                                <Col xs={4} className="border-end border-secondary-subtle">
                                                    <div className="text-body-secondary small" style={{fontSize: '0.7rem', textTransform: 'uppercase'}}>{t('products.th_cost')}</div>
                                                    <div className="fw-bold text-body-secondary mt-1">${item.product.costPrice?.toFixed(2) || '0.0'}</div>
                                                </Col>
                                                <Col xs={4}>
                                                    <div className="text-body-secondary small" style={{fontSize: '0.7rem', textTransform: 'uppercase'}}>{t('products.th_retail')}</div>
                                                    <div className="fw-bold mt-1" style={{color: THEME_COLOR}}>${item.product.unitPrice?.toFixed(2) || '0.0'}</div>
                                                </Col>
                                            </Row>
                                        </div>

                                        <div className="d-flex gap-2">
                                            {/* RBAC: ONLY ADMIN SEES ADD/DEDUCT STOCK */}
                                            {isAdmin && (
                                                <>
                                                    <Button style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} className="flex-grow-1 rounded-pill fw-bold shadow-sm text-white d-flex align-items-center justify-content-center hover-lift" onClick={() => openStockModal(item, 'ADD')}>
                                                        <FaPlus className="me-2"/> Add
                                                    </Button>
                                                    <Button variant="warning" className="rounded-circle shadow-sm border-secondary-subtle hover-lift d-flex align-items-center justify-content-center" style={{width: '40px', height: '40px'}} onClick={() => openStockModal(item, 'DEDUCT')}>
                                                        <FaMinus className="text-dark"/>
                                                    </Button>
                                                </>
                                            )}
                                            
                                            {/* EVERYONE SEES EDIT & DELETE */}
                                            <Button variant="outline-secondary" className="rounded-circle shadow-sm border-secondary-subtle hover-lift d-flex align-items-center justify-content-center flex-grow-1" onClick={() => handleOpenEdit(item)}>
                                                <FaEdit style={{color: THEME_COLOR}} className="me-2"/> Edit
                                            </Button>
                                            <Button variant="outline-danger" className="rounded-circle shadow-sm border-secondary-subtle hover-lift d-flex align-items-center justify-content-center flex-grow-1" onClick={() => handleDelete(item.product.productId)}>
                                                <FaTrash className="me-2"/> Delete
                                            </Button>
                                        </div>
                                    </Card.Body>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                ) : (
                    <div className="text-center py-5 text-body-secondary bg-body rounded-4 shadow-sm border border-secondary-subtle">{t('products.empty_state')}</div>
                )}
            </div>

            {/* SHARED PAGINATION */}
            {totalPages > 1 && (
                <div className="d-flex justify-content-center pb-4">
                    <Pagination className="mb-0 custom-pagination shadow-sm bg-body rounded-pill p-1 border border-secondary-subtle">
                        <Pagination.Prev disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} className="border-0 rounded-circle" />
                        {[...Array(totalPages)].map((_, idx) => (
                            <Pagination.Item key={idx + 1} active={idx + 1 === currentPage} onClick={() => setCurrentPage(idx + 1)} className="border-0 rounded-circle mx-1">
                                {idx + 1}
                            </Pagination.Item>
                        ))}
                        <Pagination.Next disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)} className="border-0 rounded-circle" />
                    </Pagination>
                </div>
            )}

            {/* --- CREATE/EDIT MODAL --- */}
            <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} centered size="lg" backdrop="static" contentClassName="bg-body text-body theme-transition">
                <Modal.Header closeButton className="border-secondary-subtle px-4 pt-4">
                    <Modal.Title className="fw-bold">{isEditMode ? t('products.modal_edit_title') : t('products.modal_create_title')}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmitProduct}>
                    <Modal.Body className="px-4">
                        <Row className="g-3">
                            <Col xs={12} className="text-center mb-2">
                                <div className="position-relative d-inline-block">
                                    <div className="border border-secondary-subtle rounded-4 shadow-sm d-flex align-items-center justify-content-center bg-body-tertiary" style={{ width: '120px', height: '120px', overflow:'hidden' }}>
                                        {imagePreview ? <Image src={imagePreview} fluid style={{width:'100%', height:'100%', objectFit:'cover'}} /> : <FaCamera size={40} className="text-body-secondary opacity-25"/>}
                                    </div>
                                    <Form.Label htmlFor="p-image" className="position-absolute bottom-0 end-0 bg-body border border-secondary-subtle rounded-circle p-2 shadow-sm hover-lift" style={{cursor:'pointer', transform:'translate(20%, 20%)'}}>
                                        <FaEdit style={{color: THEME_COLOR}} size={18}/>
                                    </Form.Label>
                                    <Form.Control type="file" id="p-image" className="d-none" accept="image/*" onChange={handleImageChange} />
                                </div>
                            </Col>
                            <Col xs={12} md={6}><Form.Label className="small fw-bold text-body-secondary">{t('products.label_name')}</Form.Label><Form.Control className="py-2 bg-body-tertiary text-body border-0 shadow-none" required value={productForm.productName} onChange={e => setProductForm({...productForm, productName: e.target.value})} /></Col>
                            <Col xs={12} md={6}><Form.Label className="small fw-bold text-body-secondary">{t('products.label_category')}</Form.Label><Form.Select className="py-2 bg-body-tertiary text-body border-0 shadow-none" required value={productForm.categoryId} onChange={e => setProductForm({...productForm, categoryId: e.target.value})}><option value="">Select Category...</option>{categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}</Form.Select></Col>
                            
                            <Col xs={12}><hr className="my-2 border-secondary-subtle opacity-50"/></Col>
                            
                            <Col xs={6} md={4}><Form.Label className="small fw-bold text-body-secondary">{t('products.label_base_unit')}</Form.Label><Form.Control className="py-2 bg-body-tertiary text-body border-0 shadow-none" list="units" placeholder="e.g. Pcs" required value={productForm.baseUnit} onChange={e => setProductForm({...productForm, baseUnit: e.target.value})} /></Col>
                            <Col xs={6} md={4}><Form.Label className="small fw-bold text-body-secondary">{t('products.label_purchase_unit')}</Form.Label><Form.Control className="py-2 bg-body-tertiary text-body border-0 shadow-none" list="purchaseUnits" placeholder="e.g. Box" value={productForm.purchaseUnit} onChange={e => setProductForm({...productForm, purchaseUnit: e.target.value})} /></Col>
                            <Col xs={12} md={4}><Form.Label className="small fw-bold text-body-secondary">{t('products.label_conversion')}</Form.Label><InputGroup><InputGroup.Text className="bg-body-tertiary text-body border-0">1 {productForm.purchaseUnit || 'Unit'} =</InputGroup.Text><Form.Control className="py-2 bg-body border-secondary-subtle text-body shadow-none" type="number" required value={productForm.conversionRate} onChange={e => setProductForm({...productForm, conversionRate: parseInt(e.target.value)})} /></InputGroup></Col>
                            
                            <Col xs={12}><hr className="my-2 border-secondary-subtle opacity-50"/></Col>
                            
                            <Col xs={6} md={3}>
                                <Form.Label className="small fw-bold text-body-secondary">{t('products.label_cost')}</Form.Label>
                                <InputGroup><InputGroup.Text className="bg-body-tertiary text-body border-0">$</InputGroup.Text><Form.Control className="py-2 bg-body border-secondary-subtle text-body shadow-none" type="number" required value={productForm.costPrice} onChange={e => setProductForm({...productForm, costPrice: parseFloat(e.target.value) || 0})} /></InputGroup>
                            </Col>
                            <Col xs={6} md={3}>
                                <Form.Label className="small fw-bold text-body-secondary">{t('products.label_wholesale')}</Form.Label>
                                <InputGroup><InputGroup.Text className="bg-body-tertiary text-body border-0">$</InputGroup.Text><Form.Control className="py-2 bg-body border-secondary-subtle text-body shadow-none" type="number" value={productForm.wholesalePrice} onChange={e => setProductForm({...productForm, wholesalePrice: parseFloat(e.target.value) || 0})} /></InputGroup>
                            </Col>
                            <Col xs={6} md={3}>
                                <Form.Label className="small fw-bold text-body-secondary">{t('products.label_retail')}</Form.Label>
                                <InputGroup><InputGroup.Text className="bg-body-tertiary text-body border-0">$</InputGroup.Text><Form.Control className="py-2 bg-body border-secondary-subtle text-success fw-bold shadow-none" type="number" required value={productForm.unitPrice} onChange={e => setProductForm({...productForm, unitPrice: parseFloat(e.target.value) || 0})} /></InputGroup>
                            </Col>
                            <Col xs={6} md={3}>
                                <Form.Label className="small fw-bold text-danger">{t('products.label_alert')}</Form.Label>
                                <InputGroup><InputGroup.Text className="bg-danger bg-opacity-10 text-danger border-0 px-2"><FaExclamationCircle/></InputGroup.Text><Form.Control className="py-2 bg-body border-secondary-subtle text-body shadow-none" type="number" required value={productForm.reorderLevel} onChange={e => setProductForm({...productForm, reorderLevel: parseInt(e.target.value) || 0})} /></InputGroup>
                            </Col>
                        </Row>
                        <datalist id="units"><option value="Pcs"/><option value="Kg"/><option value="Can"/><option value="Bottle"/><option value="Bag"/></datalist>
                        <datalist id="purchaseUnits"><option value="Box"/><option value="Case"/><option value="Dozen"/><option value="Sack"/><option value="Pallet"/></datalist>
                    </Modal.Body>
                    <Modal.Footer className="border-0 px-4 pb-4">
                        <Button variant="outline-secondary" className="rounded-pill px-4 fw-bold border-secondary-subtle" onClick={() => setShowCreateModal(false)} disabled={submitting}>{t('products.btn_cancel')}</Button>
                        <Button type="submit" style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} className="rounded-pill fw-bold px-4 text-white shadow-sm hover-lift" disabled={submitting}>
                            {submitting ? <Spinner size="sm" animation="border" /> : (isEditMode ? t('products.btn_update') : t('products.btn_save'))}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* --- DUAL-MODE STOCK MODAL (Add or Deduct) --- */}
            <Modal show={showStockModal} onHide={() => setShowStockModal(false)} centered size="sm" contentClassName="bg-body text-body theme-transition">
                <Modal.Header closeButton className="border-secondary-subtle px-4 pt-4">
                    <Modal.Title className="fw-bold">
                        {stockMode === 'ADD' ? t('products.modal_stock_title', 'Add Stock') : t('products.modal_deduct_title', 'Deduct Stock')}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleStockSubmit}>
                    <Modal.Body className="p-4 text-center">
                        <div className={`bg-body-tertiary rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3 border border-secondary-subtle ${stockMode === 'ADD' ? 'text-success' : 'text-warning'}`} style={{width:'60px', height:'60px'}}>
                            <FaBoxOpen size={30} />
                        </div>
                        <p className="text-body-secondary small mb-1">
                            {stockMode === 'ADD' ? t('products.adding_stock_for', 'Adding stock for') : t('products.deducting_stock_for', 'Deducting stock for')}
                        </p>
                        <h5 className="fw-bold text-body mb-1">{selectedItem?.product.productName}</h5>
                        <p className="small fw-bold mb-4" style={{color: THEME_COLOR}}>
                            Current: {selectedItem?.quantity} {selectedItem?.product.baseUnit}
                        </p>
                        
                        <div className="d-flex align-items-center justify-content-center bg-body-tertiary p-2 rounded-pill border border-secondary-subtle">
                            <Button variant="outline-secondary" className="rounded-circle border-0 shadow-sm fw-bold text-danger bg-body" style={{width: '40px', height: '40px'}} onClick={() => setStockQuantity(Math.max(0, stockQuantity - 1))}>-</Button>
                            <Form.Control type="number" className="mx-2 text-center fw-bolder fs-3 border-0 bg-transparent shadow-none p-0" style={{ width: '80px', color: stockMode === 'ADD' ? THEME_COLOR : '#ffc107' }} value={stockQuantity} onChange={e => setStockQuantity(parseInt(e.target.value) || 0)} />
                            <Button variant="outline-secondary" className="rounded-circle border-0 shadow-sm fw-bold text-success bg-body" style={{width: '40px', height: '40px'}} onClick={() => setStockQuantity(stockQuantity + 1)}>+</Button>
                        </div>
                        
                        {/* Validation warning if deducting more than exists */}
                        {stockMode === 'DEDUCT' && stockQuantity > selectedItem?.quantity && (
                            <div className="text-danger small mt-2"><FaExclamationCircle/> Cannot deduct more than available</div>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-0 justify-content-center pb-4 px-4">
                        <Button 
                            type="submit" 
                            variant={stockMode === 'ADD' ? "success" : "warning"}
                            style={stockMode === 'ADD' ? {backgroundColor: THEME_COLOR, borderColor: THEME_COLOR} : {}}
                            className={`w-100 rounded-pill fw-bold shadow-sm py-2 hover-lift ${stockMode === 'ADD' ? 'text-white' : 'text-dark'}`} 
                            disabled={submitting || stockQuantity <= 0 || (stockMode === 'DEDUCT' && stockQuantity > selectedItem?.quantity)}
                        >
                            {t('products.btn_confirm', 'Confirm')} ({stockMode === 'ADD' ? '+' : '-'}{stockQuantity})
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            <style>{`
                .min-w-200 { min-width: 200px; }
                .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s; }
                .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(0,0,0,0.05) !important; }
                .theme-transition { transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease; }
                
                .custom-pagination .page-item.active .page-link { background-color: ${THEME_COLOR}; border-color: ${THEME_COLOR}; border-radius: 50%; width: 35px; height: 35px; display: flex; align-items: center; justify-content: center; color: white;}
                .custom-pagination .page-item .page-link { border: none; background: transparent; color: var(--bs-body-color); font-weight: 500; border-radius: 50%; width: 35px; height: 35px; display: flex; align-items: center; justify-content: center;}
                .custom-pagination .page-item .page-link:hover { background-color: var(--bs-secondary-bg); color: ${THEME_COLOR}; }
                .custom-pagination .page-item.disabled .page-link { background-color: transparent; color: var(--bs-secondary-color); opacity: 0.5; }
                
                input[type=number]::-webkit-inner-spin-button, 
                input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
            `}</style>
        </Container>
    );
};

export default Products;