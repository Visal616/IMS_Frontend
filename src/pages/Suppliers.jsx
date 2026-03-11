import { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supplierService } from '../api/supplierService';
import { Container, Table, Button, Modal, Form, Spinner, Alert, Card, Row, Col, InputGroup, Pagination, Badge } from 'react-bootstrap';
import { FaPlus, FaSearch, FaArrowLeft, FaEdit, FaTrash, FaPhone, FaMapMarkerAlt, FaEnvelope, FaFilter, FaBuilding, FaUserTie } from 'react-icons/fa';

const Suppliers = () => {
    const navigate = useNavigate();
    const { THEME_COLOR } = useOutletContext(); 
    const { t } = useTranslation();
    const companyId = localStorage.getItem('selectedCompanyId');

    // --- Responsive State for Pagination ---
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    // --- State ---
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // --- Filter, Sort, Pagination State ---
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('nameAsc'); 
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    // --- Modal State ---
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        supplierName: '', contactName: '', phone: '', email: '', address: '', companyId
    });

    useEffect(() => {
        loadData();
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const data = await supplierService.getAll(companyId, 0, 1000); 
            setSuppliers(data.content || data || []); 
        } catch (err) {
            setError(t('common.no_data'));
        } finally {
            setLoading(false);
        }
    };

    const getProcessedData = () => {
        let data = [...suppliers];
        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            data = data.filter(s => 
                s.supplierName?.toLowerCase().includes(lower) ||
                s.contactName?.toLowerCase().includes(lower) ||
                s.phone?.includes(lower)
            );
        }
        data.sort((a, b) => {
            const nameA = a.supplierName?.toLowerCase() || '';
            const nameB = b.supplierName?.toLowerCase() || '';
            if (sortBy === 'nameAsc') return nameA.localeCompare(nameB);
            if (sortBy === 'nameDesc') return nameB.localeCompare(nameA);
            return 0;
        });
        return data;
    };

    const processedData = getProcessedData();
    const totalPages = Math.ceil(processedData.length / itemsPerPage);
    const currentData = processedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await supplierService.update(editingId, formData);
            } else {
                await supplierService.create({ ...formData, companyId });
            }
            setShowModal(false);
            resetForm();
            loadData();
        } catch (err) {
            alert(t('suppliers.err_save'));
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm(t('suppliers.confirm_delete'))) {
            try {
                await supplierService.delete(id);
                loadData();
            } catch (err) {
                alert(t('suppliers.err_delete'));
            }
        }
    };

    const resetForm = () => {
        setFormData({ supplierName: '', contactName: '', phone: '', email: '', address: '', companyId });
        setEditingId(null);
    };

    const openEdit = (s) => {
        setFormData(s);
        setEditingId(s.supplierId);
        setShowModal(true);
    };

    const openCreate = () => {
        resetForm();
        setShowModal(true);
    };

    // --- Smart Pagination Logic ---
    const renderPaginationItems = () => {
        let items = [];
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
            items.push(
                <Pagination.Item key={number} active={number === currentPage} onClick={() => setCurrentPage(number)} className="border-0 rounded-circle mx-1">
                    {number}
                </Pagination.Item>
            );
        }
        return items;
    };

    if (loading) return <div className="text-center mt-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></div>;

    return (
        <Container fluid className="px-0 theme-transition position-relative min-vh-100">
            {/* --- Premium Header --- */}
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                <div>
                    <Button variant="link" className="text-decoration-none text-body-secondary p-0 mb-1 hover-text-theme transition-all" onClick={() => navigate('/dashboard')}>
                        <FaArrowLeft className="me-2"/> {t('common.back_to_dashboard')}
                    </Button>
                    <h2 className="fw-bolder text-body mb-0 kh-moul fs-3 fs-md-2 d-flex align-items-center gap-3">
                        <div className="bg-body-tertiary p-2 rounded-3 border border-secondary-subtle d-none d-md-block">
                            <FaBuilding className="text-body-secondary fs-4" />
                        </div>
                        {t('suppliers.title')}
                    </h2>
                </div>
                {/* Desktop "Add" Button (Hidden on small screens since FAB takes over) */}
                <Button 
                    style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} 
                    className="px-4 py-2 fw-bold shadow-sm rounded-pill text-white d-none d-md-flex align-items-center hover-lift custom-bg-theme" 
                    onClick={openCreate}
                >
                    <FaPlus className="me-2"/> {t('suppliers.add_new')}
                </Button>
            </div>

            {error && <Alert variant="danger" className="border-0 shadow-sm rounded-4 d-flex align-items-center"><i className="bi bi-exclamation-triangle-fill me-3 fs-5"></i> {error}</Alert>}

            {/* --- Search & Filter Bar --- */}
            <Card className="bg-body border-0 shadow-sm rounded-4 mb-4 p-2 p-md-3 theme-transition">
                <Row className="g-3 align-items-center m-0">
                    <Col xs={12} md={5} className="px-2">
                        <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                            <InputGroup.Text className="bg-body-tertiary border-0 ps-4 pe-2"><FaSearch className="text-body-secondary"/></InputGroup.Text>
                            <Form.Control 
                                className="border-0 bg-body-tertiary text-body shadow-none py-2 px-2" 
                                placeholder={t('suppliers.search_placeholder')}
                                value={searchTerm}
                                onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                            />
                        </InputGroup>
                    </Col>
                    <Col xs={7} md={3} className="px-2">
                        <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                            <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2 d-none d-sm-flex"><FaFilter className="text-body-secondary"/></InputGroup.Text>
                            <Form.Select 
                                className="shadow-none border-0 bg-body-tertiary text-body py-2 px-2" 
                                value={sortBy} 
                                onChange={e => setSortBy(e.target.value)}
                            >
                                <option value="nameAsc">{t('suppliers.filter_az')}</option>
                                <option value="nameDesc">{t('suppliers.filter_za')}</option>
                            </Form.Select>
                        </InputGroup>
                    </Col>
                    <Col xs={5} md={4} className="text-end px-2 mt-3 mt-md-0">
                         <Badge bg="secondary" className="px-3 py-2 rounded-pill fw-medium fs-6 bg-opacity-10 text-body border border-secondary-subtle">
                            {t('common.total')}: <span className="fw-bolder" style={{color: THEME_COLOR}}>{processedData.length}</span>
                         </Badge>
                    </Col>
                </Row>
            </Card>

            {/* --- DESKTOP VIEW: PREMIUM DATA TABLE --- */}
            <div className="d-none d-md-block">
                <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden mb-4 theme-transition">
                    <Table hover responsive className="align-middle mb-0 text-body custom-table">
                        <thead className="bg-body-tertiary text-body-secondary text-uppercase x-small border-bottom border-secondary-subtle">
                            <tr>
                                <th className="ps-4 py-3 border-0 fw-bold">{t('suppliers.th_supplier')}</th>
                                <th className="border-0 fw-bold">{t('suppliers.th_contact')}</th>
                                <th className="border-0 fw-bold">{t('suppliers.th_info')}</th>
                                <th className="border-0 fw-bold">{t('suppliers.th_address')}</th>
                                <th className="text-center border-0 fw-bold pe-4">{t('suppliers.th_actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentData.length > 0 ? (
                                currentData.map(s => (
                                    <tr key={s.supplierId} className="hover-lift-subtle transition-all">
                                        <td className="ps-4 py-3">
                                            <div className="d-flex align-items-center">
                                                <div className="bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3 text-success flex-shrink-0" style={{width: '45px', height: '45px'}}>
                                                    <FaBuilding size={18} />
                                                </div>
                                                <span className="fw-bold text-body fs-6">{s.supplierName}</span>
                                            </div>
                                        </td>
                                        <td className="text-body fw-medium">
                                            {s.contactName ? <div className="bg-body-tertiary d-inline-block px-3 py-1 rounded-pill border border-secondary-subtle"><FaUserTie className="me-2 text-body-secondary"/>{s.contactName}</div> : <span className="text-body-secondary">-</span>}
                                        </td>
                                        <td>
                                            <div className="d-flex flex-column small">
                                                {s.phone && <span className="text-body fw-bold mb-1"><FaPhone className="me-2 text-body-secondary" size={12}/>{s.phone}</span>}
                                                {s.email && <span className="text-body-secondary"><FaEnvelope className="me-2 text-body-secondary" size={12}/>{s.email}</span>}
                                            </div>
                                        </td>
                                        <td className="text-body-secondary small text-wrap" style={{maxWidth: '250px', lineHeight: '1.4'}}>
                                            {s.address ? <div className="d-flex align-items-start"><FaMapMarkerAlt className="me-2 mt-1 flex-shrink-0 opacity-75"/> <span>{s.address}</span></div> : '-'}
                                        </td>
                                        <td className="text-center pe-4">
                                            <div className="d-flex justify-content-end gap-2">
                                                <Button variant="outline-secondary" size="sm" className="rounded-circle shadow-sm border-secondary-subtle hover-lift d-flex align-items-center justify-content-center bg-body" style={{width: '38px', height: '38px'}} onClick={() => openEdit(s)}>
                                                    <FaEdit style={{color: THEME_COLOR}}/>
                                                </Button>
                                                <Button variant="outline-danger" size="sm" className="rounded-circle shadow-sm border-secondary-subtle hover-lift d-flex align-items-center justify-content-center bg-body" style={{width: '38px', height: '38px'}} onClick={() => handleDelete(s.supplierId)}>
                                                    <FaTrash/>
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan="5" className="text-center py-5 text-body-secondary">{t('suppliers.empty_state')}</td></tr>
                            )}
                        </tbody>
                    </Table>
                </Card>
            </div>

            {/* --- MOBILE VIEW: CONTACT CARDS --- */}
            <div className="d-md-none mb-5 pb-5">
                {currentData.length > 0 ? (
                    <Row className="g-3">
                        {currentData.map(s => (
                            <Col xs={12} key={s.supplierId}>
                                <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden h-100 theme-transition position-relative">
                                    <div className="position-absolute top-0 start-0 h-100" style={{ width: '4px', backgroundColor: THEME_COLOR }}></div>
                                    <Card.Body className="p-3 ps-4">
                                        <div className="d-flex align-items-center border-bottom border-secondary-subtle pb-3 mb-3">
                                            <div className="bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3 text-success flex-shrink-0" style={{width: '45px', height: '45px'}}>
                                                <FaBuilding size={18}/>
                                            </div>
                                            <div className="flex-grow-1">
                                                <div className="fw-bolder text-body fs-6 mb-1">{s.supplierName}</div>
                                                <Badge bg="light" text="dark" className="border border-secondary-subtle fw-medium bg-body-tertiary px-2 py-1 text-body">
                                                    <FaUserTie className="me-1"/> {s.contactName || 'N/A'}
                                                </Badge>
                                            </div>
                                        </div>

                                        <div className="small mb-3 ms-1">
                                            <div className="d-flex align-items-center mb-2">
                                                <div className="bg-body-tertiary p-2 rounded-circle me-3"><FaPhone className="text-body-secondary" size={12}/></div>
                                                <span className="text-body fw-bold">{s.phone || 'N/A'}</span>
                                            </div>
                                            <div className="d-flex align-items-center mb-2">
                                                <div className="bg-body-tertiary p-2 rounded-circle me-3"><FaEnvelope className="text-body-secondary" size={12}/></div>
                                                <span className="text-body-secondary text-break">{s.email || 'N/A'}</span>
                                            </div>
                                            <div className="d-flex align-items-start">
                                                <div className="bg-body-tertiary p-2 rounded-circle me-3 mt-1"><FaMapMarkerAlt className="text-body-secondary" size={12}/></div>
                                                <span className="text-body-secondary text-wrap mt-1">{s.address || 'N/A'}</span>
                                            </div>
                                        </div>

                                        <div className="d-flex gap-2">
                                            <Button variant="outline-secondary" className="flex-grow-1 rounded-pill fw-bold shadow-sm border-secondary-subtle d-flex align-items-center justify-content-center hover-lift bg-body-tertiary" onClick={() => openEdit(s)}>
                                                <FaEdit className="me-2" style={{color: THEME_COLOR}}/> {t('suppliers.edit_title', 'Edit')}
                                            </Button>
                                            <Button variant="outline-danger" className="rounded-circle shadow-sm border-secondary-subtle hover-lift d-flex align-items-center justify-content-center bg-body-tertiary" style={{width: '42px', height: '42px'}} onClick={() => handleDelete(s.supplierId)}>
                                                <FaTrash/>
                                            </Button>
                                        </div>
                                    </Card.Body>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                ) : (
                    <div className="text-center py-5 text-body-secondary bg-body rounded-4 shadow-sm border border-secondary-subtle">{t('suppliers.empty_state')}</div>
                )}
            </div>

            {/* --- SHARED PAGINATION --- */}
            {totalPages > 1 && (
                <div className="d-flex justify-content-center pb-4">
                    <Pagination className="mb-0 custom-pagination shadow-sm bg-body rounded-pill p-1 border border-secondary-subtle">
                        <Pagination.Prev disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} className="border-0 rounded-circle" />
                        {renderPaginationItems()}
                        <Pagination.Next disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)} className="border-0 rounded-circle" />
                    </Pagination>
                </div>
            )}

            {/* --- UNIVERSAL FLOATING ACTION BUTTON --- */}
            <Button 
                className="position-fixed shadow-lg d-flex align-items-center justify-content-center hover-scale border-0"
                style={{ bottom: '30px', right: '30px', width: '65px', height: '65px', borderRadius: '50%', backgroundColor: THEME_COLOR, zIndex: 1040 }}
                onClick={openCreate}
                title={t('suppliers.create_title')}
            >
                <FaPlus size={24} className="text-white" />
            </Button>

            {/* --- MODAL WITH FLOATING LABELS --- */}
            <Modal show={showModal} onHide={() => setShowModal(false)} centered backdrop="static" contentClassName="bg-body text-body theme-transition border-0 shadow-lg rounded-4">
                <Modal.Header closeButton className="border-secondary-subtle px-4 pt-4 pb-3">
                    <div className="d-flex align-items-center">
                        <div className="bg-body-tertiary p-2 rounded-circle me-3 border border-secondary-subtle">
                            <FaBuilding style={{color: THEME_COLOR}} size={20}/>
                        </div>
                        <Modal.Title className="fw-bolder">{editingId ? t('suppliers.edit_title') : t('suppliers.create_title')}</Modal.Title>
                    </div>
                </Modal.Header>
                <Form onSubmit={handleSave}>
                    <Modal.Body className="px-4 py-4">
                        <div className="custom-input-wrapper mb-4">
                            <Form.Control 
                                className="custom-form-control"
                                required 
                                value={formData.supplierName} 
                                onChange={e => setFormData({...formData, supplierName: e.target.value})} 
                                placeholder=" " 
                            />
                            <label className="custom-floating-label">{t('suppliers.company_name')} <span className="text-danger">*</span></label>
                        </div>
                        
                        <Row className="g-3 mb-4">
                            <Col md={6}>
                                <div className="custom-input-wrapper">
                                    <Form.Control 
                                        className="custom-form-control"
                                        value={formData.contactName} 
                                        onChange={e => setFormData({...formData, contactName: e.target.value})} 
                                        placeholder=" " 
                                    />
                                    <label className="custom-floating-label">{t('suppliers.contact_name')}</label>
                                </div>
                            </Col>
                            <Col md={6}>
                                <div className="custom-input-wrapper">
                                    <Form.Control 
                                        className="custom-form-control"
                                        value={formData.phone} 
                                        onChange={e => setFormData({...formData, phone: e.target.value})} 
                                        placeholder=" " 
                                    />
                                    <label className="custom-floating-label">{t('suppliers.phone')}</label>
                                </div>
                            </Col>
                        </Row>

                        <div className="custom-input-wrapper mb-4">
                            <Form.Control 
                                className="custom-form-control"
                                type="email" 
                                value={formData.email} 
                                onChange={e => setFormData({...formData, email: e.target.value})} 
                                placeholder=" " 
                            />
                            <label className="custom-floating-label">{t('suppliers.email')}</label>
                        </div>

                        <div className="custom-input-wrapper">
                            <Form.Control 
                                className="custom-form-control"
                                as="textarea" 
                                style={{ height: '100px', paddingTop: '28px' }}
                                value={formData.address} 
                                onChange={e => setFormData({...formData, address: e.target.value})} 
                                placeholder=" " 
                            />
                            <label className="custom-floating-label">{t('suppliers.address')}</label>
                        </div>
                    </Modal.Body>
                    <Modal.Footer className="border-0 px-4 pb-4 pt-0">
                        <Button variant="outline-secondary" className="rounded-pill px-4 fw-bold border-secondary-subtle bg-body-tertiary" onClick={() => setShowModal(false)}>{t('suppliers.btn_cancel')}</Button>
                        <Button type="submit" style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} className="rounded-pill px-5 text-white fw-bold shadow-sm hover-lift">
                            {editingId ? t('suppliers.btn_update') : t('suppliers.btn_save')}
                        </Button>
                    </Modal.Footer>
                </Form>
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
                
                /* Custom Pagination overrides */
                .custom-pagination .page-item.active .page-link { background-color: ${THEME_COLOR}; border-color: ${THEME_COLOR}; border-radius: 50%; width: 35px; height: 35px; display: flex; align-items: center; justify-content: center; color: white;}
                .custom-pagination .page-item .page-link { border: none; background: transparent; color: var(--bs-body-color); font-weight: 500; border-radius: 50%; width: 35px; height: 35px; display: flex; align-items: center; justify-content: center;}
                .custom-pagination .page-item .page-link:hover { background-color: var(--bs-secondary-bg); color: ${THEME_COLOR}; }
                .custom-pagination .page-item.disabled .page-link { background-color: transparent; color: var(--bs-secondary-color); opacity: 0.5; }

                /* CSS-Only Floating Labels for Modal */
                .custom-input-wrapper { position: relative; width: 100%; }
                .custom-form-control { 
                    height: 58px; padding: 24px 16px 8px; border-radius: 12px; 
                    background-color: var(--bs-tertiary-bg) !important; border: 1px solid var(--bs-border-color-translucent) !important; 
                    width: 100%; transition: all 0.2s ease; font-size: 1rem; color: var(--bs-body-color) !important; box-shadow: none !important;
                }
                .custom-form-control:focus { background-color: var(--bs-body-bg) !important; border-color: ${THEME_COLOR} !important; box-shadow: 0 4px 15px rgba(102,204,102,0.15) !important; }
                .custom-floating-label { 
                    position: absolute; left: 16px; top: 50%; transform: translateY(-50%); 
                    color: var(--bs-secondary-color); pointer-events: none; transition: all 0.2s ease; margin: 0; font-weight: 500;
                }
                textarea.custom-form-control ~ .custom-floating-label { top: 24px; }
                .custom-form-control:focus ~ .custom-floating-label, .custom-form-control:not(:placeholder-shown) ~ .custom-floating-label { 
                    top: 14px; font-size: 0.75rem; font-weight: 700; color: ${THEME_COLOR}; 
                }
            `}</style>
        </Container>
    );
};

export default Suppliers;