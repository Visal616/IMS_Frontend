import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// --- REAL API SERVICES ---
import { productService } from '../api/productService';
import { transferService } from '../api/transferService'; 
import { branchService } from '../api/branchService'; 

import { Container, Table, Button, Card, Row, Col, Form, InputGroup, Spinner, Badge, Modal, ButtonGroup } from 'react-bootstrap';
import { FaArrowLeft, FaSave, FaPlus, FaTrash, FaCheck, FaTimes, FaSearch, FaFilter, FaExchangeAlt, FaTruck, FaMapMarkerAlt, FaBoxOpen, FaInfoCircle, FaClipboardCheck, FaArrowUp, FaArrowDown, FaAlignLeft } from 'react-icons/fa';

// ==========================================
// HELPER COMPONENT: PRODUCT SEARCH
// ==========================================
const ProductSearchInput = ({ products, value, onChange }) => {
    const { t } = useTranslation();
    const [searchTerm, setSearchTerm] = useState('');
    const [showList, setShowList] = useState(false);
    const wrapperRef = useRef(null);

    useEffect(() => {
        const selected = products.find(p => String(p.product?.productId || p.product?.id) === String(value));
        setSearchTerm(selected ? (selected.product.productName || selected.product.name) : '');
    }, [value, products]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setShowList(false);
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const filteredProducts = products.filter(p => {
        const pName = p.product?.productName || p.product?.name || '';
        return pName.toLowerCase().includes(searchTerm.toLowerCase());
    });

    return (
        <div ref={wrapperRef} className="position-relative w-100">
            <InputGroup className="hover-border-theme transition-all rounded-3 overflow-hidden border border-secondary-subtle">
                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2"><FaBoxOpen className="text-body-secondary"/></InputGroup.Text>
                <Form.Control
                    type="text"
                    className={`border-0 bg-body-tertiary text-body shadow-none py-2 px-2 custom-search-input ${!value && searchTerm ? "is-invalid" : ""}`}
                    placeholder={t('transfer.type_product', 'វាយឈ្មោះទំនិញ...')}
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

            {/* Z-INDEX AND POSITION FIX TO PREVENT CUTOFF */}
            {showList && searchTerm && (
                <div className="position-absolute w-100 bg-body border border-secondary-subtle shadow-lg rounded-4 start-0 mt-1" 
                     style={{ zIndex: 9999, maxHeight: '250px', overflowY: 'auto', top: '100%' }}>
                    {filteredProducts.length > 0 ? (
                        filteredProducts.map(p => {
                            const pId = p.product?.productId || p.product?.id;
                            const pName = p.product?.productName || p.product?.name;
                            return (
                                <div 
                                    key={`search-prod-${pId}`} 
                                    className="p-3 border-bottom border-secondary-subtle hover-bg-tertiary transition-all position-relative"
                                    style={{cursor:'pointer'}}
                                    onMouseDown={(e) => { 
                                        e.preventDefault(); 
                                        setSearchTerm(pName);
                                        onChange(pId); 
                                        setShowList(false);
                                    }}
                                >
                                    <div className="position-absolute top-0 start-0 h-100" style={{ width: '4px', backgroundColor: p.quantity <= 0 ? 'var(--bs-danger)' : 'var(--bs-success)' }}></div>
                                    <div className="fw-bold text-body mb-1 ps-2">{pName}</div>
                                    <div className="text-body-secondary small ps-2">
                                        {t('transfer.current_stock', 'ស្តុកបច្ចុប្បន្ន')}: <span className={p.quantity <= 0 ? "text-danger fw-bold" : "text-success fw-bold"}>{p.quantity} {p.product?.baseUnit || ''}</span>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="p-4 text-body-secondary small text-center">{t('transfer.no_results', 'រកមិនឃើញទំនិញ')}</div>
                    )}
                </div>
            )}
        </div>
    );
};

// ==========================================
// MAIN COMPONENT: PRODUCT TRANSFER
// ==========================================
const ProductTransfer = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    
    const THEME_COLOR = "#66cc66"; 
    
    const currentBranchId = localStorage.getItem('selectedBranchId'); 
    const companyId = localStorage.getItem('selectedCompanyId');
    const getRealRole = () => {
    const savedRole = localStorage.getItem('userRole');
    if (savedRole) return savedRole;
    
    const token = localStorage.getItem('jwt_token');
    if (!token) return 'STAFF';
    
    try {
        // This splits the JWT and decodes the payload (the middle part)
        const payload = JSON.parse(atob(token.split('.')[1])); 
        
        // Spring Boot usually saves roles as 'role', 'roles', or inside an authority array
        return payload.role || payload.roles || (payload.authorities && payload.authorities[0]?.authority) || 'STAFF';
    } catch (e) {
        return 'STAFF';
    }
    };

    const userRole = getRealRole();

    const isAdmin = ['ADMIN', 'OWNER', 'ROLE_ADMIN'].includes(String(userRole).toUpperCase());

    const [view, setView] = useState('list'); 
    
    const [transfers, setTransfers] = useState([]);
    const [allBranches, setAllBranches] = useState([]); 
    const [branches, setBranches] = useState([]); 
    const [products, setProducts] = useState([]);
    const [loadingList, setLoadingList] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [filterDirection, setFilterDirection] = useState('ALL'); 
    const [filterStatus, setFilterStatus] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedTransfer, setSelectedTransfer] = useState(null);

    const [submitting, setSubmitting] = useState(false);
    const [transferMode, setTransferMode] = useState('SEND'); 
    const [targetBranchId, setTargetBranchId] = useState('');
    const [description, setDescription] = useState('');
    const [items, setItems] = useState([{ productId: '', quantity: 1 }]);

    const formatSafeDate = (rawDate) => {
        if (!rawDate) return 'N/A';
        try {
            if (Array.isArray(rawDate)) {
                const [year, month, day, hour=0, min=0] = rawDate;
                return new Date(year, month - 1, day, hour, min).toLocaleDateString();
            }
            const d = new Date(rawDate);
            if (isNaN(d.getTime())) return 'N/A';
            return d.toLocaleDateString();
        } catch (e) {
            return 'N/A';
        }
    };

    useEffect(() => {
        if(currentBranchId) loadInitialData();
    }, [currentBranchId]);

    const loadInitialData = async () => {
        setLoadingList(true);
        try {
            const [transfersRes, prodRes, branchRes] = await Promise.allSettled([
                transferService.getAll(currentBranchId),
                productService.getBranchInventory(currentBranchId),
                branchService.getAll(companyId)
            ]);
            
            if (transfersRes.status === 'fulfilled') setTransfers(transfersRes.value || []);
            if (prodRes.status === 'fulfilled') setProducts(prodRes.value || []);
            
            if (branchRes.status === 'fulfilled') {
                const bData = branchRes.value.content || branchRes.value || [];
                
                // DE-DUPLICATE BRANCHES BY NAME
                const uniqueBranches = [];
                const seenNames = new Set();
                
                bData.forEach(b => {
                    const nameLower = (b.branchName || b.name || '').toLowerCase();
                    const bId = String(b.branchId || b.id);
                    
                    if (nameLower && !seenNames.has(nameLower)) {
                        seenNames.add(nameLower);
                        uniqueBranches.push(b);
                    }
                });
                
                setAllBranches(uniqueBranches);
                setBranches(uniqueBranches.filter(b => String(b.branchId || b.id) !== String(currentBranchId)));
            }
        } catch (err) {
            console.error("Unexpected error during initial load:", err);
        } finally {
            setLoadingList(false);
        }
    };

    const getProcessedData = () => {
        let data = [...transfers];
        
        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            data = data.filter(t => {
                const fromIdStr = String(t.fromBranchId || t.fromBranch?.branchId || t.fromBranch?.id);
                const toIdStr = String(t.toBranchId || t.toBranch?.branchId || t.toBranch?.id);
                
                const fromName = (t.fromBranchName || t.fromBranch?.branchName || allBranches.find(b => String(b.branchId||b.id) === fromIdStr)?.branchName || '').toLowerCase();
                const toName = (t.toBranchName || t.toBranch?.branchName || allBranches.find(b => String(b.branchId||b.id) === toIdStr)?.branchName || '').toLowerCase();
                const reason = (t.description || '').toLowerCase();

                return fromName.includes(lower) || toName.includes(lower) || reason.includes(lower);
            });
        }
        
        if (filterDirection === 'OUT') {
            data = data.filter(t => String(t.fromBranchId || t.fromBranch?.branchId || t.fromBranch?.id) === String(currentBranchId));
        } else if (filterDirection === 'IN') {
            data = data.filter(t => String(t.toBranchId || t.toBranch?.branchId || t.toBranch?.id) === String(currentBranchId));
        }

        if (filterStatus) {
            data = data.filter(t => (t.status || t.transferStatus || t.transfer_status || '').toLowerCase() === filterStatus.toLowerCase());
        }

        data.sort((a, b) => {
            const dateA = new Date(a.transferDate || a.createdAt || a.date || 0).getTime();
            const dateB = new Date(b.transferDate || b.createdAt || b.date || 0).getTime();
            return dateB - dateA; 
        });

        return data;
    };

    const processedData = getProcessedData();
    const currentData = processedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const handleStatusUpdate = async (id, newStatus) => {
        let confirmMsg = '';
        if (newStatus === 'In Transit') confirmMsg = t('transfer.confirm_approve', 'អនុម័តការផ្ទេរ?');
        if (newStatus === 'Completed') confirmMsg = t('transfer.confirm_receive', 'ទទួលទំនិញ?');
        if (newStatus === 'Rejected') confirmMsg = t('transfer.confirm_reject', 'បដិសេធ?');
        if (newStatus === 'Cancelled') confirmMsg = t('transfer.confirm_cancel', 'បោះបង់?');

        if (window.confirm(confirmMsg)) {
            try {
                await transferService.updateStatus(id, newStatus);
                loadInitialData(); 
                if (selectedTransfer) setShowDetailsModal(false); 
                alert(t('transfer.success_update', 'ជោគជ័យ'));
            } catch (err) {
                console.error(err);
                alert(t('transfer.error_update', 'បរាជ័យ'));
            }
        }
    };

    const switchToForm = () => {
        setView('form');
        setTargetBranchId('');
        setDescription('');
        setItems([{ productId: '', quantity: 1 }]);
    };

    const updateItem = (index, field, value) => {
        const newItems = [...items];
        newItems[index][field] = value;
        setItems(newItems);
    };

    const addItem = () => setItems([...items, { productId: '', quantity: 1 }]);
    const removeItem = (index) => setItems(items.filter((_, i) => i !== index));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!targetBranchId) return alert(t('transfer.select_target', 'សូមជ្រើសរើសសាខា!'));
        if (items.some(i => !i.productId || i.quantity <= 0)) return alert(t('transfer.check_items', 'ពិនិត្យទំនិញ!'));

        if (!window.confirm(t('transfer.confirm_request', 'បញ្ជាក់?'))) return;

        setSubmitting(true);
        try {
            const finalFromId = transferMode === 'SEND' ? currentBranchId : targetBranchId;
            const finalToId = transferMode === 'SEND' ? targetBranchId : currentBranchId;

            const data = { 
                fromBranchId: finalFromId, 
                toBranchId: finalToId, 
                description, 
                createdBy: userRole, 
                items: items.map(i => ({ productId: i.productId, quantity: parseInt(i.quantity) }))
            };
            
            await transferService.create(data);
            
            setView('list');
            loadInitialData();
            alert(t('transfer.request_success', 'ជោគជ័យ!'));
        } catch (err) {
            console.error(err);
            alert(t('transfer.error_submit', 'បរាជ័យ!'));
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusBadge = (rawStatus) => {
        const status = (rawStatus || '').toLowerCase();
        switch(status) {
            case 'pending': return <Badge bg="warning" text="dark" className="px-3 py-2 rounded-pill fw-medium">{t('transfer.status_pending', 'Pending')}</Badge>;
            case 'in transit': return <Badge bg="info" className="px-3 py-2 rounded-pill fw-medium text-white">{t('transfer.status_transit', 'In Transit')}</Badge>;
            case 'completed': return <Badge bg="success" className="px-3 py-2 rounded-pill fw-medium" style={{backgroundColor: THEME_COLOR}}>{t('transfer.status_completed', 'Completed')}</Badge>;
            case 'rejected': 
            case 'cancelled': return <Badge bg="danger" className="px-3 py-2 rounded-pill fw-medium">{t('transfer.status_rejected', 'Rejected')}</Badge>;
            default: return <Badge bg="secondary">{rawStatus || 'N/A'}</Badge>;
        }
    };

    if (view === 'list') {
        return (
            <Container fluid className="px-0 theme-transition position-relative min-vh-100 pb-5">
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                    <div>
                        <Button variant="link" className="text-decoration-none text-body-secondary p-0 mb-1 hover-text-theme transition-all" onClick={() => navigate('/dashboard')}>
                            <FaArrowLeft className="me-2"/> {t('common.back', 'Back')}
                        </Button>
                        <h2 className="fw-bolder text-body mb-0 kh-moul fs-3 fs-md-2 d-flex align-items-center gap-3">
                            <div className="p-2 rounded-3 border border-secondary-subtle d-none d-md-block" style={{backgroundColor: `${THEME_COLOR}15`}}>
                                <FaExchangeAlt className="fs-4" style={{color: THEME_COLOR}} />
                            </div>
                            {t('transfer.title', 'Inter-Branch Transfer')}
                        </h2>
                    </div>
                    <Button 
                        style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} 
                        className="px-4 py-2 fw-bold shadow-sm rounded-pill text-white d-none d-md-flex align-items-center hover-lift custom-bg-theme" 
                        onClick={switchToForm}
                    >
                        <FaPlus className="me-2"/> {t('transfer.new_transfer', 'New Transfer')}
                    </Button>
                </div>

                <Card className="bg-body border-0 shadow-sm rounded-4 mb-4 p-2 p-md-3 theme-transition overflow-visible">
                    <Row className="g-3 align-items-center m-0">
                        <Col xs={12} md={4} lg={3} className="px-2">
                            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                                <InputGroup.Text className="bg-body-tertiary border-0 ps-4 pe-2"><FaSearch className="text-body-secondary"/></InputGroup.Text>
                                <Form.Control 
                                    className="border-0 bg-body-tertiary text-body shadow-none py-2 px-2" 
                                    placeholder={t('transfer.search_branch', 'ស្វែងរកសាខា ឬមូលហេតុ...')}
                                    value={searchTerm} 
                                    onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }} 
                                />
                            </InputGroup>
                        </Col>
                        <Col xs={12} md={4} lg={4} className="px-2">
                            <div className="d-flex bg-body-tertiary rounded-pill p-1 border border-secondary-subtle">
                                <Button 
                                    style={filterDirection === 'ALL' ? {backgroundColor: THEME_COLOR, borderColor: THEME_COLOR, color: 'white'} : {}}
                                    variant={filterDirection === 'ALL' ? 'primary' : 'link'} 
                                    className={`flex-grow-1 rounded-pill text-decoration-none fw-bold ${filterDirection !== 'ALL' ? 'text-body-secondary' : ''}`}
                                    onClick={() => {setFilterDirection('ALL'); setCurrentPage(1);}}
                                >
                                    {t('transfer.all', 'All')}
                                </Button>
                                <Button 
                                    variant={filterDirection === 'OUT' ? 'warning' : 'link'} 
                                    className={`flex-grow-1 rounded-pill text-decoration-none fw-bold ${filterDirection !== 'OUT' ? 'text-body-secondary' : ''}`}
                                    onClick={() => {setFilterDirection('OUT'); setCurrentPage(1);}}
                                >
                                    {t('transfer.out', 'Sent')}
                                </Button>
                                <Button 
                                    variant={filterDirection === 'IN' ? 'info' : 'link'} 
                                    className={`flex-grow-1 rounded-pill text-decoration-none fw-bold text-white ${filterDirection !== 'IN' ? 'text-body-secondary' : ''}`}
                                    onClick={() => {setFilterDirection('IN'); setCurrentPage(1);}}
                                >
                                    {t('transfer.in', 'Received')}
                                </Button>
                            </div>
                        </Col>
                        <Col xs={12} md={4} lg={3} className="px-2">
                            <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                                <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2 d-none d-sm-flex"><FaFilter className="text-body-secondary"/></InputGroup.Text>
                                <Form.Select className="shadow-none border-0 bg-body-tertiary text-body py-2 px-2" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setCurrentPage(1); }}>
                                    <option value="">{t('transfer.status_filter', 'Status')}</option>
                                    <option value="Pending">{t('transfer.status_pending', 'Pending')}</option>
                                    <option value="In Transit">{t('transfer.status_transit', 'In Transit')}</option>
                                    <option value="Completed">{t('transfer.status_completed', 'Completed')}</option>
                                    <option value="Rejected">{t('transfer.status_rejected', 'Rejected')}</option>
                                </Form.Select>
                            </InputGroup>
                        </Col>
                    </Row>
                </Card>

                <div className="d-block w-100">
                    <Card className="bg-body border-0 shadow-sm rounded-4 mb-4 theme-transition" style={{ overflow: 'visible' }}>
                        <div className="table-wrapper-custom" style={{ overflowX: 'auto', overflowY: 'visible', paddingBottom: '10px' }}>
                            <Table hover className="align-middle mb-0 text-body custom-table">
                                <thead className="bg-body-tertiary text-body-secondary text-uppercase x-small border-bottom border-secondary-subtle">
                                    <tr>
                                        <th className="ps-4 py-3 border-0 fw-bold">{t('transfer.date', 'Date')}</th>
                                        <th className="border-0 fw-bold">{t('transfer.direction', 'Direction')}</th>
                                        <th className="border-0 fw-bold">{t('transfer.reason', 'Reason')}</th>
                                        <th className="border-0 fw-bold">{t('transfer.items', 'Items')}</th>
                                        <th className="border-0 fw-bold">{t('transfer.status', 'Status')}</th>
                                        <th className="text-end border-0 fw-bold pe-4">{t('common.action', 'Action')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loadingList ? (
                                        <tr><td colSpan="6" className="text-center py-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></td></tr>
                                    ) : currentData.length > 0 ? (
                                        currentData.map((tData, index) => {
                                            const displayId = tData.id || tData.transferId || tData.transfer_id;
                                            // Fallback to index if no ID to stop React Key Error
                                            const safeKey = `trf-row-${displayId ? displayId : index}`; 
                                            
                                            const rawDate = tData.transferDate || tData.createdAt || tData.date || tData.transfer_date;
                                            const safeDate = formatSafeDate(rawDate);

                                            // ID Extraction handling nested objects vs raw UUIDs
                                            const fromId = String(tData.fromBranchId || tData.fromBranch?.branchId || tData.fromBranch?.id);
                                            const toId = String(tData.toBranchId || tData.toBranch?.branchId || tData.toBranch?.id);
                                            const isOutgoing = fromId === String(currentBranchId);
                                            
                                            const fromObj = allBranches.find(b => String(b.branchId||b.id) === fromId);
                                            const toObj = allBranches.find(b => String(b.branchId||b.id) === toId);

                                            const fromName = tData.fromBranchName || tData.fromBranch?.branchName || tData.fromBranch?.name || fromObj?.branchName || fromObj?.name || t('transfer.unknown', 'Unknown');
                                            const toName = tData.toBranchName || tData.toBranch?.branchName || tData.toBranch?.name || toObj?.branchName || toObj?.name || t('transfer.unknown', 'Unknown');
                                            
                                            const itemsCount = tData.items?.length || tData.transferDetails?.length || 0;
                                            const status = tData.status || tData.transferStatus || tData.transfer_status;

                                            return (
                                            <tr key={safeKey} className="hover-lift-subtle transition-all">
                                                <td className="ps-4 py-3 text-body fw-bold text-nowrap">{safeDate}</td>
                                                <td className="text-nowrap">
                                                    {isOutgoing ? (
                                                        <div className="d-flex align-items-center text-warning fw-bold">
                                                            <FaArrowUp className="me-2"/>
                                                            <div>
                                                                <div className="small text-body-secondary">{t('transfer.to', 'To')}:</div>
                                                                {toName}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="d-flex align-items-center text-info fw-bold">
                                                            <FaArrowDown className="me-2"/>
                                                            <div>
                                                                <div className="small text-body-secondary">{t('transfer.from', 'From')}:</div>
                                                                {fromName}
                                                            </div>
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="text-body-secondary" style={{maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                                                    {tData.description || <span className="text-muted fst-italic">-</span>}
                                                </td>
                                                <td className="fw-medium text-nowrap">{itemsCount} {t('transfer.unit_type', 'Items')}</td>
                                                <td className="text-nowrap">{getStatusBadge(status)}</td>
                                                <td className="text-end pe-4">
                                                    <Button variant="outline-primary" size="sm" className="rounded-circle shadow-sm hover-lift bg-body border-secondary-subtle" style={{width: '38px', height: '38px', color: THEME_COLOR}} onClick={() => {setSelectedTransfer(tData); setShowDetailsModal(true);}}>
                                                        <FaInfoCircle/>
                                                    </Button>
                                                </td>
                                            </tr>
                                        )})
                                    ) : (
                                        <tr><td colSpan="6" className="text-center py-5 text-body-secondary">{t('transfer.no_records', 'No records')}</td></tr>
                                    )}
                                </tbody>
                            </Table>
                        </div>
                    </Card>
                </div>

                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered contentClassName="bg-body text-body theme-transition border-0 shadow-lg rounded-4">
                    <Modal.Header closeButton className="border-secondary-subtle px-4 pt-4 pb-3">
                        <Modal.Title className="fw-bolder d-flex align-items-center kh-moul">
                            <div className="p-2 rounded-circle me-3 border border-secondary-subtle" style={{backgroundColor: `${THEME_COLOR}15`}}><FaExchangeAlt style={{color: THEME_COLOR}}/></div>
                            {t('transfer.details_title', 'Details')} - <span className="ms-2 fs-6 text-secondary">{selectedTransfer?.id || selectedTransfer?.transferId || 'N/A'}</span>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="px-4 pb-4">
                        {selectedTransfer && (() => {
                            const rawStatus = selectedTransfer.status || selectedTransfer.transferStatus || '';
                            const currentStatus = rawStatus.toLowerCase(); 
                            
                            const modalFromId = String(selectedTransfer.fromBranchId || selectedTransfer.fromBranch?.branchId || selectedTransfer.fromBranch?.id);
                            const modalToId = String(selectedTransfer.toBranchId || selectedTransfer.toBranch?.branchId || selectedTransfer.toBranch?.id);
                            
                            const fromObj = allBranches.find(b => String(b.branchId||b.id) === modalFromId);
                            const toObj = allBranches.find(b => String(b.branchId||b.id) === modalToId);

                            const modalFromName = selectedTransfer.fromBranchName || selectedTransfer.fromBranch?.branchName || selectedTransfer.fromBranch?.name || fromObj?.branchName || fromObj?.name || t('transfer.unknown', 'Unknown');
                            const modalToName = selectedTransfer.toBranchName || selectedTransfer.toBranch?.branchName || selectedTransfer.toBranch?.name || toObj?.branchName || toObj?.name || t('transfer.unknown', 'Unknown');
                            
                            const modalDate = formatSafeDate(selectedTransfer.transferDate || selectedTransfer.createdAt || selectedTransfer.date);
                            const detailsArray = selectedTransfer.items || selectedTransfer.transferDetails || [];
                            
                            return (
                            <div>
                                <div className="mb-5 mt-3 position-relative px-md-5 d-none d-sm-block">
                                    <div className="position-absolute top-50 start-0 end-0 bg-secondary-subtle" style={{height: '4px', transform: 'translateY(-50%)', zIndex: 1}}></div>
                                    <div className="position-absolute top-50 start-0 transition-all" 
                                        style={{
                                            height: '4px', transform: 'translateY(-50%)', zIndex: 1, backgroundColor: THEME_COLOR,
                                            width: currentStatus === 'pending' ? '0%' : 
                                                   currentStatus === 'in transit' ? '50%' : 
                                                   currentStatus === 'completed' ? '100%' : '0%'
                                        }}>
                                    </div>
                                    <div className="d-flex justify-content-between position-relative" style={{zIndex: 2}}>
                                        <div className="d-flex flex-column align-items-center text-center" style={{width: '100px'}}>
                                            <div className={`rounded-circle d-flex align-items-center justify-content-center mb-2 ${currentStatus !== 'rejected' ? 'text-white' : 'bg-body-tertiary text-muted'}`} style={{width: '40px', height: '40px', border: '3px solid white', boxShadow: '0 0 0 2px var(--bs-body-bg)', backgroundColor: currentStatus !== 'rejected' ? THEME_COLOR : ''}}>
                                                <FaClipboardCheck size={18}/>
                                            </div>
                                            <span className="fw-bold small">{t('transfer.step_request', 'Request')}</span>
                                        </div>
                                        <div className="d-flex flex-column align-items-center text-center" style={{width: '100px'}}>
                                            <div className={`rounded-circle d-flex align-items-center justify-content-center mb-2 
                                                ${currentStatus === 'rejected' ? 'bg-danger text-white' : 
                                                  ['in transit', 'completed'].includes(currentStatus) ? 'text-white' : 
                                                  'bg-body-tertiary text-muted border border-secondary-subtle'}`} 
                                                style={{width: '40px', height: '40px', border: '3px solid white', boxShadow: '0 0 0 2px var(--bs-body-bg)', backgroundColor: ['in transit', 'completed'].includes(currentStatus) ? THEME_COLOR : ''}}>
                                                {currentStatus === 'rejected' ? <FaTimes size={18}/> : <FaTruck size={18}/>}
                                            </div>
                                            <span className={`fw-bold small ${currentStatus === 'rejected' ? 'text-danger' : ''}`}>
                                                {currentStatus === 'rejected' ? t('transfer.step_rejected', 'Rejected') : t('transfer.step_transit', 'Transit')}
                                            </span>
                                        </div>
                                        <div className="d-flex flex-column align-items-center text-center" style={{width: '100px'}}>
                                            <div className={`rounded-circle d-flex align-items-center justify-content-center mb-2 
                                                ${currentStatus === 'completed' ? 'text-white' : 'bg-body-tertiary text-muted border border-secondary-subtle'}`} 
                                                style={{width: '40px', height: '40px', border: '3px solid white', boxShadow: '0 0 0 2px var(--bs-body-bg)', backgroundColor: currentStatus === 'completed' ? THEME_COLOR : ''}}>
                                                <FaMapMarkerAlt size={18}/>
                                            </div>
                                            <span className="fw-bold small">{t('transfer.step_receive', 'Received')}</span>
                                        </div>
                                    </div>
                                </div>

                                <Row className="g-3 mb-3">
                                    <Col sm={6}>
                                        <Card className="bg-body-tertiary border-secondary-subtle border-0 h-100 rounded-4">
                                            <Card.Body className="p-3">
                                                <div className="text-body-secondary small fw-bold mb-1">{t('transfer.from_branch', 'From Branch')}</div>
                                                <div className="fw-bolder text-body">{modalFromName}</div>
                                                <div className="text-body-secondary small mt-2">{t('transfer.by', 'By')}: {selectedTransfer.createdBy || selectedTransfer.requestedBy || 'N/A'}</div>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col sm={6}>
                                        <Card className="bg-body-tertiary border-secondary-subtle border-0 h-100 rounded-4">
                                            <Card.Body className="p-3 text-sm-end">
                                                <div className="text-body-secondary small fw-bold mb-1">{t('transfer.to_branch', 'To Branch')}</div>
                                                <div className="fw-bolder text-body">{modalToName}</div>
                                                <div className="text-body-secondary small mt-2">{t('transfer.transfer_date', 'Date')}: {modalDate}</div>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                </Row>

                                {selectedTransfer.description && (
                                    <Card className="bg-body-tertiary border-secondary-subtle border-0 rounded-4 mb-4">
                                        <Card.Body className="p-3">
                                            <div className="text-body-secondary small fw-bold mb-1 d-flex align-items-center">
                                                <FaAlignLeft className="me-2"/> {t('transfer.reason', 'Reason')}
                                            </div>
                                            <div className="text-body fw-medium">{selectedTransfer.description}</div>
                                        </Card.Body>
                                    </Card>
                                )}

                                <h6 className="fw-bolder mb-3 text-body">{t('transfer.items_list', 'Items List')}</h6>
                                <Card className="border-secondary-subtle border-0 rounded-4 overflow-hidden mb-4 bg-body shadow-sm">
                                    <Table hover size="sm" responsive className="mb-0 text-body align-middle">
                                        <thead className="bg-body-tertiary text-body-secondary">
                                            <tr>
                                                <th className="py-2 ps-3 border-0 text-nowrap">{t('transfer.item_name', 'Product Name')}</th>
                                                <th className="text-end py-2 pe-3 border-0 text-nowrap">{t('transfer.quantity', 'Qty')}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {detailsArray.map((item, idx) => {
                                                const pId = item.productId || item.product?.productId || item.product?.id;
                                                const matchedProd = products.find(p => String(p.product?.productId || p.product?.id) === String(pId));
                                                const prodName = item.productName || item.product?.productName || item.product?.name || matchedProd?.product?.productName || matchedProd?.product?.name || t('transfer.unknown_product', 'Unknown Product');
                                                
                                                return (
                                                    <tr key={`modal-item-${idx}`}>
                                                        <td className="ps-3 py-2 fw-medium text-nowrap">{prodName}</td>
                                                        <td className="text-end py-2 pe-3 fw-bold" style={{color: THEME_COLOR}}>{item.quantity}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </Table>
                                </Card>

                                <div className="d-flex flex-wrap gap-2 justify-content-end pt-3 border-top border-secondary-subtle mt-4">
                                    <Button variant="outline-secondary" className="rounded-pill px-4 fw-bold" onClick={() => setShowDetailsModal(false)}>
                                        {t('common.close', 'Close')}
                                    </Button>
                                    
                                    {isAdmin && currentStatus === 'pending' && modalFromId === String(currentBranchId) && (
                                        <>
                                            <Button variant="danger" className="rounded-pill fw-bold shadow-sm" onClick={() => handleStatusUpdate(selectedTransfer.id || selectedTransfer.transferId, 'Rejected')}>
                                                <FaTimes className="me-1"/> {t('transfer.btn_reject', 'Reject')}
                                            </Button>
                                            <Button className="rounded-pill fw-bold shadow-sm text-white border-0" style={{backgroundColor: THEME_COLOR}} onClick={() => handleStatusUpdate(selectedTransfer.id || selectedTransfer.transferId, 'In Transit')}>
                                                <FaCheck className="me-1"/> {t('transfer.btn_approve', 'Approve')}
                                            </Button>
                                        </>
                                    )}

                                    {modalToId === String(currentBranchId) && currentStatus === 'in transit' && (
                                        <>
                                            <Button variant="danger" className="rounded-pill fw-bold shadow-sm" onClick={() => handleStatusUpdate(selectedTransfer.id || selectedTransfer.transferId, 'Rejected')}>
                                                <FaTimes className="me-1"/> {t('transfer.btn_reject_delivery', 'Reject Delivery')}
                                            </Button>
                                            
                                            <Button className="rounded-pill fw-bold shadow-sm border-0 text-white" style={{backgroundColor: THEME_COLOR}} onClick={() => handleStatusUpdate(selectedTransfer.id || selectedTransfer.transferId, 'Completed')}>
                                                <FaMapMarkerAlt className="me-1"/> {t('transfer.btn_receive', 'Receive')}
                                            </Button>
                                        </>
                                    )}

                                    {modalFromId === String(currentBranchId) && currentStatus === 'pending' && (
                                        <Button variant="outline-danger" className="rounded-pill fw-bold" onClick={() => handleStatusUpdate(selectedTransfer.id || selectedTransfer.transferId, 'Cancelled')}>
                                            {t('transfer.confirm_cancel', 'Cancel')}
                                        </Button>
                                    )}
                                </div>
                            </div>
                            );
                        })()}
                    </Modal.Body>
                </Modal>
                
                <Button 
                    className="position-fixed shadow-lg d-flex align-items-center justify-content-center hover-scale border-0 d-md-none"
                    style={{ bottom: '30px', right: '30px', width: '65px', height: '65px', borderRadius: '50%', backgroundColor: THEME_COLOR, zIndex: 1040 }}
                    onClick={switchToForm}
                >
                    <FaPlus size={24} className="text-white" />
                </Button>

                <style>{`
                    .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                    .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s; }
                    .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(0,0,0,0.08) !important; }
                    .hover-scale { transition: transform 0.2s, box-shadow 0.2s; }
                    .hover-scale:hover { transform: scale(1.1); box-shadow: 0 15px 25px rgba(102, 204, 102, 0.4) !important; }
                    .theme-transition { transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease; }
                    .custom-bg-theme:hover { filter: brightness(1.05); }
                    .hover-border-theme:focus-within { border-color: ${THEME_COLOR} !important; box-shadow: 0 0 0 0.25rem rgba(102, 204, 102, 0.25); }
                    
                    /* OVERRIDES FOR CUTOFF DROPDOWN */
                    .table-wrapper-custom { overflow: visible !important; }
                    .table-wrapper-custom table { border-collapse: separate; border-spacing: 0; }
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
                    <div className="p-2 rounded-3 border border-secondary-subtle d-none d-md-block" style={{backgroundColor: `${THEME_COLOR}15`}}>
                        <FaExchangeAlt className="fs-4" style={{color: THEME_COLOR}} />
                    </div>
                    {t('transfer.new_transfer', 'New Transfer')}
                </h2>
            </div>

            <Form onSubmit={handleSubmit} className="px-3">
                <Row className="g-4">
                    <Col lg={4}>
                        <Card className="bg-body border-0 shadow-sm rounded-4 mb-4 theme-transition position-sticky" style={{top: '20px', zIndex: 100}}>
                            <Card.Body className="p-4">
                                
                                <div className="mb-4">
                                    <ButtonGroup className="w-100 shadow-sm rounded-pill overflow-hidden border border-secondary-subtle">
                                        <Button 
                                            variant={transferMode === 'SEND' ? "primary" : "light"} 
                                            className="fw-bold border-0 py-2"
                                            style={transferMode === 'SEND' ? {backgroundColor: THEME_COLOR, color: 'white'} : {}}
                                            onClick={() => setTransferMode('SEND')}
                                        >
                                            <FaArrowUp className="me-2"/> {t('transfer.mode_send', 'Send')}
                                        </Button>
                                        <Button 
                                            variant={transferMode === 'REQUEST' ? "primary" : "light"} 
                                            className="fw-bold border-0 py-2"
                                            style={transferMode === 'REQUEST' ? {backgroundColor: THEME_COLOR, color: 'white'} : {}}
                                            onClick={() => setTransferMode('REQUEST')}
                                        >
                                            <FaArrowDown className="me-2"/> {t('transfer.mode_request', 'Request')}
                                        </Button>
                                    </ButtonGroup>
                                </div>

                                <h6 className="fw-bolder mb-4 text-body"><FaMapMarkerAlt className="me-2" style={{color: THEME_COLOR}}/>{t('transfer.target_branch', 'Target Branch')}</h6>
                                
                                <div className="custom-input-wrapper mb-4">
                                    <Form.Select className="custom-form-control pt-4 fw-bold" style={{color: THEME_COLOR}} value={targetBranchId} onChange={e => setTargetBranchId(e.target.value)} required>
                                        <option value="">-- {t('transfer.select_branch', 'Select Branch')} --</option>
                                        {branches.map(b => <option key={`opt-${b.branchId || b.id}`} value={b.branchId || b.id}>{b.branchName}</option>)}
                                    </Form.Select>
                                    <label className="custom-floating-label" style={{top: '14px', fontSize: '0.75rem', fontWeight: '700', color: THEME_COLOR}}>
                                        {transferMode === 'SEND' ? t('transfer.to', 'To') : t('transfer.from', 'From')} *
                                    </label>
                                </div>
                                
                                <div className="custom-input-wrapper mb-4">
                                    <Form.Control as="textarea" className="custom-form-control" style={{height: '100px', paddingTop: '28px'}} value={description} onChange={e => setDescription(e.target.value)} placeholder=" "/>
                                    <label className="custom-floating-label" style={{top: '20px'}}>{t('transfer.reason', 'Reason')}</label>
                                </div>

                                <Button type="submit" size="lg" style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} className="w-100 rounded-pill border-0 text-white shadow-sm hover-lift kh-moul mt-2" disabled={submitting}>
                                    {submitting ? <Spinner size="sm" animation="border" /> : <><FaSave className="me-2"/> {t('transfer.btn_submit_request', 'Submit')}</>}
                                </Button>
                            </Card.Body>
                        </Card>
                    </Col>

                    <Col lg={8}>
                        <Card className="bg-body border-0 shadow-sm rounded-4 theme-transition overflow-visible" style={{minHeight: '600px'}}>
                            <Card.Body className="p-0">
                                <div className="d-flex justify-content-between align-items-center p-4 border-bottom border-secondary-subtle">
                                    <h6 className="fw-bolder mb-0 text-body d-flex align-items-center"><FaBoxOpen className="me-2" style={{color: THEME_COLOR}}/>{t('transfer.items_list', 'Items List')}</h6>
                                    <Button variant="outline-primary" size="sm" className="rounded-pill px-3 fw-bold border-secondary-subtle hover-lift" style={{color: THEME_COLOR}} onClick={addItem}>
                                        <FaPlus className="me-1"/> {t('transfer.add_row', 'Add Row')}
                                    </Button>
                                </div>
                                
                                <div className="table-wrapper-custom" style={{ overflowX: 'auto', overflowY: 'visible', minHeight: '400px', paddingBottom: '150px' }}>
                                    <Table className="align-middle mb-0 text-body border-0" style={{ minWidth: '600px' }}>
                                        <thead className="bg-body-tertiary text-body-secondary small text-uppercase">
                                            <tr>
                                                <th className="border-0 ps-4 py-3 fw-bold" style={{ width: '60%' }}>{t('transfer.item_name', 'Item Name')}</th>
                                                <th className="border-0 fw-bold" style={{ width: '25%' }}>{t('transfer.quantity', 'Qty')}</th>
                                                <th className="border-0 text-center pe-4" style={{ width: '15%' }}></th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {items.map((item, index) => (
                                                <tr key={`form-item-${index}`} className="border-bottom border-secondary-subtle">
                                                    <td className="ps-4 py-3 position-relative">
                                                        <ProductSearchInput 
                                                            products={products}
                                                            value={item.productId}
                                                            onChange={(newId) => updateItem(index, 'productId', newId)}
                                                        />
                                                    </td>
                                                    <td>
                                                        <Form.Control type="number" min="1" value={item.quantity} onChange={e => updateItem(index, 'quantity', e.target.value)} className="bg-body-tertiary border-secondary-subtle shadow-none text-body fw-bold text-center rounded-3 py-2"/>
                                                    </td>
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
                                    </Table>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </Form>

            <style>{`
                .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s; }
                .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(0,0,0,0.08) !important; }
                .hover-scale { transition: transform 0.2s, box-shadow 0.2s; }
                .hover-scale:hover { transform: scale(1.1); box-shadow: 0 15px 25px rgba(102, 204, 102, 0.4) !important; }
                .theme-transition { transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease; }
                
                .custom-bg-theme:hover { filter: brightness(1.05); }
                .hover-bg-tertiary:hover { background-color: var(--bs-tertiary-bg); }

                .custom-input-wrapper { position: relative; width: 100%; }
                .custom-form-control { height: 58px; padding: 24px 16px 8px; border-radius: 12px; background-color: var(--bs-tertiary-bg) !important; border: 1px solid var(--bs-border-color-translucent) !important; width: 100%; transition: all 0.2s ease; font-size: 1rem; color: var(--bs-body-color) !important; box-shadow: none !important; }
                .custom-search-input { height: 45px !important; padding: 10px 16px !important; border-radius: 0 12px 12px 0 !important; }
                .custom-form-control:focus { background-color: var(--bs-body-bg) !important; border-color: ${THEME_COLOR} !important; box-shadow: 0 4px 15px rgba(102, 204, 102, 0.2) !important; }
                .custom-floating-label { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--bs-secondary-color); pointer-events: none; transition: all 0.2s ease; margin: 0; font-weight: 500; }
                .custom-form-control:focus ~ .custom-floating-label, .custom-form-control:not(:placeholder-shown) ~ .custom-floating-label { top: 14px; font-size: 0.75rem; font-weight: 700; color: ${THEME_COLOR}; }
                
                /* OVERRIDES FOR CUTOFF DROPDOWN */
                .table-wrapper-custom { overflow: visible !important; }
                .table-wrapper-custom table { border-collapse: separate; border-spacing: 0; }
            `}</style>
        </Container>
    );
};

export default ProductTransfer;