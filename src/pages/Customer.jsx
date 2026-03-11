import { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { customerService } from '../api/customerService'; 
import { Container, Table, Button, Card, Row, Col, Form, InputGroup, Spinner, Modal, Badge, Pagination } from 'react-bootstrap';
import { FaArrowLeft, FaPlus, FaTrash, FaEdit, FaSearch, FaUser, FaPhone, FaMapMarkerAlt, FaFilter } from 'react-icons/fa';

const Customer = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { THEME_COLOR } = useOutletContext(); 

    // --- Responsive State ---
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    // --- Data State ---
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // --- Server-Side State ---
    const [totalPages, setTotalPages] = useState(1);
    const [totalElements, setTotalElements] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8; 

    // --- Filter & Sort State ---
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('customerNameAsc'); 
    
    // --- Multi-Tenant Context ---
    const companyId = localStorage.getItem('selectedCompanyId'); 

    // --- Modal State ---
    const [showModal, setShowModal] = useState(false);
    const [isEdit, setIsEdit] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({ 
        customerId: '', 
        customerName: '', 
        phone: '', 
        address: '', 
        contactName: '', 
        email: '' 
    });

    // Smart Debounced Fetch
    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            loadCustomers();
        }, 300);
        return () => clearTimeout(delayDebounceFn);
    }, [currentPage, searchTerm, sortBy]);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const loadCustomers = async () => {
        setLoading(true);
        try {
            const springPage = currentPage - 1; 
            
            // Map UI Sort to API Sort
            let sortField = 'customerName';
            let sortDir = 'asc';
            if (sortBy === 'nameDesc') sortDir = 'desc';
            if (sortBy === 'phone') sortField = 'phone';

            const data = await customerService.getAll(companyId, springPage, itemsPerPage, searchTerm, sortField, sortDir);
            
            setCustomers(data.content || []);
            setTotalPages(data.totalPages || 1);
            setTotalElements(data.totalElements || 0);
        } catch (err) {
            setError(t('common.no_data'));
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const payload = { ...formData, companyId }; 

            if (isEdit) {
                await customerService.update(formData.customerId, payload);
            } else {
                delete payload.customerId; 
                
                await customerService.create(payload);
                setCurrentPage(1); 
            }
            setShowModal(false);
            loadCustomers();
        } catch (err) { 
            alert(t('customers.err_save')); 
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if(window.confirm(t('customers.confirm_delete'))) {
            try {
                await customerService.delete(id);
                if (customers.length === 1 && currentPage > 1) {
                    setCurrentPage(currentPage - 1);
                } else {
                    loadCustomers();
                }
            } catch (err) {
                alert(t('customers.err_delete'));
            }
        }
    };

    const renderPaginationItems = () => {
        let items = [];
        for (let number = 1; number <= totalPages; number++) {
            if (number === 1 || number === totalPages || (number >= currentPage - 1 && number <= currentPage + 1)) {
                items.push(
                    <Pagination.Item key={number} active={number === currentPage} onClick={() => setCurrentPage(number)}>
                        {number}
                    </Pagination.Item>
                );
            }
        }
        return items;
    };

    if (loading && customers.length === 0) return <div className="text-center mt-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></div>;

    return (
        <Container fluid className="px-0 theme-transition position-relative min-vh-100">
            
            {/* --- Header --- */}
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                <div>
                    <Button variant="link" className="text-decoration-none text-body-secondary p-0 mb-1 hover-text-theme transition-all" onClick={() => navigate('/dashboard')}>
                        <FaArrowLeft className="me-2"/> {t('common.back_to_dashboard')}
                    </Button>
                    <h2 className="fw-bolder text-body mb-0 kh-moul fs-3 fs-md-2 d-flex align-items-center gap-3">
                        <div className="bg-body-tertiary p-2 rounded-3 border border-secondary-subtle d-none d-md-block">
                            <FaUser className="text-body-secondary fs-4" />
                        </div>
                        {t('customers.title')}
                    </h2>
                </div>
                <Button 
                    style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} 
                    className="px-4 py-2 fw-bold shadow-sm rounded-pill text-white d-none d-md-flex align-items-center hover-lift custom-bg-theme" 
                    onClick={() => { setIsEdit(false); setFormData({ customerId: '', customerName: '', phone: '', address: '' }); setShowModal(true); }}
                >
                    <FaPlus className="me-2"/> {t('customers.create_title')}
                </Button>
            </div>

            {/* --- Filter Bar --- */}
            <Card className="bg-body border-0 shadow-sm rounded-4 mb-4 p-2 p-md-3 theme-transition">
                <Row className="g-3 align-items-center m-0">
                    <Col xs={12} md={5} className="px-2">
                        <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                            <InputGroup.Text className="bg-body-tertiary border-0 ps-4 pe-2"><FaSearch className="text-body-secondary"/></InputGroup.Text>
                            <Form.Control 
                                className="border-0 bg-body-tertiary text-body shadow-none py-2 px-2" 
                                placeholder={t('customers.search_placeholder')}
                                value={searchTerm}
                                onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                            />
                        </InputGroup>
                    </Col>
                    <Col xs={7} md={3} className="px-2">
                        <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                            <InputGroup.Text className="bg-body-tertiary border-0 ps-3 pe-2"><FaFilter className="text-body-secondary"/></InputGroup.Text>
                            <Form.Select 
                                className="shadow-none border-0 bg-body-tertiary text-body py-2 px-2" 
                                value={sortBy} 
                                onChange={e => setSortBy(e.target.value)}
                            >
                                <option value="nameAsc">{t('customers.filter_az')}</option>
                                <option value="nameDesc">{t('customers.filter_za')}</option>
                                <option value="phone">{t('customers.th_phone')}</option>
                            </Form.Select>
                        </InputGroup>
                    </Col>
                    <Col xs={5} md={4} className="text-end px-2">
                         <Badge bg="secondary" className="px-3 py-2 rounded-pill fw-medium fs-6 bg-opacity-10 text-body border border-secondary-subtle">
                            {t('common.total')}: <span className="fw-bolder" style={{color: THEME_COLOR}}>{totalElements}</span>
                         </Badge>
                    </Col>
                </Row>
            </Card>

            {/* --- Desktop Table --- */}
            <div className="d-none d-md-block">
                <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden mb-4 theme-transition">
                    <Table hover responsive className="align-middle mb-0 text-body custom-table">
                        <thead className="bg-body-tertiary text-body-secondary text-uppercase x-small border-bottom border-secondary-subtle">
                            <tr>
                                <th className="ps-4 py-3 border-0 fw-bold">{t('customers.th_customer')}</th>
                                <th className="border-0 fw-bold">{t('customers.th_phone')}</th>
                                <th className="border-0 fw-bold">{t('customers.th_address')}</th>
                                <th className="text-center border-0 fw-bold pe-4">{t('customers.th_actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customers.map(c => (
                                <tr key={c.customerId} className="hover-lift-subtle transition-all">
                                    <td className="ps-4 py-3">
                                        <div className="d-flex align-items-center">
                                            <div className="bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3 text-success" style={{width: '45px', height: '45px'}}>
                                                <FaUser size={18} />
                                            </div>
                                            <span className="fw-bold text-body fs-6">{c.customerName}</span>
                                        </div>
                                    </td>
                                    <td>{c.phone || '-'}</td>
                                    <td className="text-body-secondary small text-wrap" style={{maxWidth: '300px'}}>{c.address || '-'}</td>
                                    <td className="text-center pe-4">
                                        <div className="d-flex justify-content-end gap-2">
                                            <Button variant="outline-secondary" size="sm" className="rounded-circle bg-body" onClick={() => { setIsEdit(true); setFormData(c); setShowModal(true); }}>
                                                <FaEdit style={{color: THEME_COLOR}}/>
                                            </Button>
                                            <Button variant="outline-danger" size="sm" className="rounded-circle bg-body" onClick={() => handleDelete(c.customerId)}>
                                                <FaTrash/>
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </Card>
            </div>

            {/* --- Mobile View --- */}
            <div className="d-md-none mb-5">
                <Row className="g-3">
                    {customers.map(c => (
                        <Col xs={12} key={c.customerId}>
                            <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden p-3 position-relative theme-transition">
                                <div className="position-absolute top-0 start-0 h-100" style={{ width: '4px', backgroundColor: THEME_COLOR }}></div>
                                <div className="d-flex justify-content-between align-items-start mb-3">
                                    <div className="fw-bolder fs-6">{c.customerName}</div>
                                    <div className="d-flex gap-2">
                                        <FaEdit className="text-secondary" onClick={() => { setIsEdit(true); setFormData(c); setShowModal(true); }}/>
                                        <FaTrash className="text-danger" onClick={() => handleDelete(c.customerId)}/>
                                    </div>
                                </div>
                                <div className="small text-body-secondary"><FaPhone className="me-2"/>{c.phone || 'N/A'}</div>
                                <div className="small text-body-secondary text-truncate"><FaMapMarkerAlt className="me-2"/>{c.address || 'N/A'}</div>
                            </Card>
                        </Col>
                    ))}
                </Row>
            </div>

            {/* --- Pagination --- */}
            {totalPages > 1 && (
                <div className="d-flex justify-content-center pb-4">
                    <Pagination className="custom-pagination shadow-sm bg-body rounded-pill p-1">
                        <Pagination.Prev disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} />
                        {renderPaginationItems()}
                        <Pagination.Next disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)} />
                    </Pagination>
                </div>
            )}

            {/* --- FAB --- */}
            <Button 
                className="position-fixed shadow-lg d-flex align-items-center justify-content-center border-0"
                style={{ bottom: '30px', right: '30px', width: '65px', height: '65px', borderRadius: '50%', backgroundColor: THEME_COLOR, zIndex: 1040 }}
                onClick={() => { setIsEdit(false); setFormData({ customerId: '', customerName: '', phone: '', address: '' }); setShowModal(true); }}
            >
                <FaPlus size={24} className="text-white" />
            </Button>

            {/* --- Modal --- */}
            <Modal show={showModal} onHide={() => setShowModal(false)} centered backdrop="static" contentClassName="bg-body rounded-4 border-0 shadow-lg">
                <Modal.Header closeButton className="border-secondary-subtle px-4">
                    <Modal.Title className="fw-bolder">{isEdit ? t('customers.edit_title') : t('customers.create_title')}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body className="p-4">
                        <Form.Group className="mb-4 custom-input-wrapper">
                            <Form.Control className="custom-form-control" required value={formData.customerName} onChange={e => setFormData({...formData, customerName: e.target.value})} placeholder=" " />
                            <label className="custom-floating-label">{t('customers.label_name')}*</label>
                        </Form.Group>
                        <Form.Group className="mb-4 custom-input-wrapper">
                            <Form.Control className="custom-form-control" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder=" " />
                            <label className="custom-floating-label">{t('customers.label_phone')}</label>
                        </Form.Group>
                        <Form.Group className="custom-input-wrapper">
                            <Form.Control as="textarea" className="custom-form-control" style={{height: '100px', paddingTop: '28px'}} value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder=" " />
                            <label className="custom-floating-label">{t('customers.label_address')}</label>
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer className="border-0 px-4 pb-4">
                        <Button variant="outline-secondary" className="rounded-pill px-4" onClick={() => setShowModal(false)}>{t('customers.btn_cancel')}</Button>
                        <Button type="submit" style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} className="rounded-pill px-5 text-white fw-bold shadow-sm" disabled={submitting}>
                            {submitting ? <Spinner size="sm" animation="border" /> : (isEdit ? t('customers.btn_update') : t('customers.btn_save'))}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            <style>{`
                .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                .hover-lift:hover { transform: translateY(-2px); transition: 0.2s; }
                .custom-pagination .page-item.active .page-link { background-color: ${THEME_COLOR}; border-color: ${THEME_COLOR}; border-radius: 50%; color: white; margin: 0 4px; }
                .custom-pagination .page-link { border: none; background: transparent; color: var(--bs-body-color); border-radius: 50%; width: 35px; height: 35px; display: flex; align-items: center; justify-content: center; }
                
                .custom-input-wrapper { position: relative; }
                .custom-form-control { height: 58px; padding: 24px 16px 8px; border-radius: 12px; background-color: var(--bs-tertiary-bg) !important; border: 1px solid var(--bs-border-color-translucent) !important; }
                .custom-floating-label { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--bs-secondary-color); pointer-events: none; transition: all 0.2s ease; margin: 0; }
                .custom-form-control:focus ~ .custom-floating-label, .custom-form-control:not(:placeholder-shown) ~ .custom-floating-label { top: 14px; font-size: 0.75rem; font-weight: 700; color: ${THEME_COLOR}; }
                textarea.custom-form-control ~ .custom-floating-label { top: 24px; }
            `}</style>
        </Container>
    );
};

export default Customer;