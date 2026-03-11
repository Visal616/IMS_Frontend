import { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { roleService } from '../api/roleService';
import { Container, Table, Button, Card, Row, Col, Form, InputGroup, Spinner, Modal, Badge, Pagination } from 'react-bootstrap';
import { FaArrowLeft, FaPlus, FaTrash, FaEdit, FaSearch, FaUserShield, FaAlignLeft, FaFilter } from 'react-icons/fa';

const Roles = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();

    const context = useOutletContext();
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    let THEME_COLOR = context?.THEME_COLOR || '#66cc66';

    // --- Data State ---
    const [allRoles, setAllRoles] = useState([]);
    const [displayedRoles, setDisplayedRoles] = useState([]);
    const [loading, setLoading] = useState(true);

    // --- Pagination & Filter State ---
    const [totalPages, setTotalPages] = useState(1);
    const [totalElements, setTotalElements] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('nameAsc');

    // --- Modal State ---
    const [showModal, setShowModal] = useState(false);
    const [isEdit, setIsEdit] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        roleId: '',
        roleName: '',
        description: ''
    });

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Initial Data Load
    useEffect(() => {
        loadRoles();
    }, []);

    // Client-side Filter, Sort, and Paginate
    useEffect(() => {
        applyFiltersAndPagination();
    }, [allRoles, currentPage, searchTerm, sortBy]);

    const loadRoles = async () => {
        setLoading(true);
        try {
            const data = await roleService.getAll();
            setAllRoles(data || []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const applyFiltersAndPagination = () => {
        let result = [...allRoles];

        // 1. Search
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            result = result.filter(r => 
                (r.roleName && r.roleName.toLowerCase().includes(lowerSearch)) ||
                (r.description && r.description.toLowerCase().includes(lowerSearch))
            );
        }

        // 2. Sort
        if (sortBy === 'nameAsc') {
            result.sort((a, b) => (a.roleName || '').localeCompare(b.roleName || ''));
        } else if (sortBy === 'nameDesc') {
            result.sort((a, b) => (b.roleName || '').localeCompare(a.roleName || ''));
        }

        // 3. Paginate
        setTotalElements(result.length);
        setTotalPages(Math.ceil(result.length / itemsPerPage) || 1);
        
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        setDisplayedRoles(result.slice(startIndex, endIndex));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const payload = { 
                roleName: formData.roleName.toUpperCase(),
                description: formData.description 
            };

            if (isEdit) {
                await roleService.update(formData.roleId, payload);
            } else {
                await roleService.create(payload);
                setCurrentPage(1);
            }
            
            setShowModal(false);
            loadRoles();
        } catch (error) {
            console.error(error);
            alert(t('roles.err_save', 'Error saving role.'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm(t('roles.confirm_delete', 'Are you sure you want to delete this role?'))) {
            try {
                await roleService.delete(id);
                if (displayedRoles.length === 1 && currentPage > 1) {
                    setCurrentPage(currentPage - 1);
                } else {
                    loadRoles();
                }
            } catch (error) {
                alert(t('roles.err_delete', 'Cannot delete. This role is currently in use.'));
            }
        }
    };

    const openAddModal = () => {
        setIsEdit(false);
        setFormData({ roleId: '', roleName: '', description: '' });
        setShowModal(true);
    };

    const openEditModal = (role) => {
        setIsEdit(true);
        setFormData(role);
        setShowModal(true);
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

    if (loading && allRoles.length === 0) return <div className="text-center mt-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></div>;

    return (
        <Container fluid className="px-0 theme-transition position-relative min-vh-100">
            
            {/* --- Header --- */}
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                <div>
                    <Button variant="link" className="text-decoration-none text-body-secondary p-0 mb-1 hover-text-theme transition-all" onClick={() => navigate('/dashboard')}>
                        <FaArrowLeft className="me-2"/> {t('common.back_to_dashboard', 'Back')}
                    </Button>
                    <h2 className="fw-bolder text-body mb-0 kh-moul fs-3 fs-md-2 d-flex align-items-center gap-3">
                        <div className="bg-body-tertiary p-2 rounded-3 border border-secondary-subtle d-none d-md-block">
                            <FaUserShield className="text-body-secondary fs-4" />
                        </div>
                        {t('roles.title', 'Roles Management')}
                    </h2>
                </div>
                <Button 
                    style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} 
                    className="px-4 py-2 fw-bold shadow-sm rounded-pill text-white d-none d-md-flex align-items-center hover-lift custom-bg-theme" 
                    onClick={openAddModal}
                >
                    <FaPlus className="me-2"/> {t('roles.create_title', 'Create Role')}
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
                                placeholder={t('roles.search_placeholder', 'Search roles...')}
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
                                onChange={e => { setSortBy(e.target.value); setCurrentPage(1); }}
                            >
                                <option value="nameAsc">{t('common.filter_az', 'Name A-Z')}</option>
                                <option value="nameDesc">{t('common.filter_za', 'Name Z-A')}</option>
                            </Form.Select>
                        </InputGroup>
                    </Col>
                    <Col xs={5} md={4} className="text-end px-2">
                         <Badge bg="secondary" className="px-3 py-2 rounded-pill fw-medium fs-6 bg-opacity-10 text-body border border-secondary-subtle">
                            {t('common.total', 'Total')}: <span className="fw-bolder" style={{color: THEME_COLOR}}>{totalElements}</span>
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
                                <th className="ps-4 py-3 border-0 fw-bold" style={{ width: '100px' }}>{t('roles.th_id', 'ID')}</th>
                                <th className="border-0 fw-bold">{t('roles.th_role', 'Role Name')}</th>
                                <th className="border-0 fw-bold">{t('roles.th_desc', 'Description')}</th>
                                <th className="text-center border-0 fw-bold pe-4">{t('common.th_actions', 'Actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {displayedRoles.map(role => (
                                <tr key={role.roleId} className="hover-lift-subtle transition-all">
                                    <td className="ps-4 py-3 fw-bold text-muted">#{role.roleId}</td>
                                    <td>
                                        <div className="d-flex align-items-center">
                                            <div className="bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3 text-success" style={{width: '45px', height: '45px'}}>
                                                <FaUserShield size={18} />
                                            </div>
                                            <span className="fw-bold text-body fs-6">{role.roleName}</span>
                                        </div>
                                    </td>
                                    <td className="text-body-secondary small text-wrap" style={{maxWidth: '300px'}}>{role.description || '-'}</td>
                                    <td className="text-center pe-4">
                                        <div className="d-flex justify-content-end gap-2">
                                            <Button variant="outline-secondary" size="sm" className="rounded-circle bg-body" onClick={() => openEditModal(role)}>
                                                <FaEdit style={{color: THEME_COLOR}}/>
                                            </Button>
                                            <Button variant="outline-danger" size="sm" className="rounded-circle bg-body" onClick={() => handleDelete(role.roleId)}>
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
                    {displayedRoles.map(role => (
                        <Col xs={12} key={role.roleId}>
                            <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden p-3 position-relative theme-transition">
                                <div className="position-absolute top-0 start-0 h-100" style={{ width: '4px', backgroundColor: THEME_COLOR }}></div>
                                <div className="d-flex justify-content-between align-items-start mb-3">
                                    <div className="fw-bolder fs-6">{role.roleName}</div>
                                    <div className="d-flex gap-2">
                                        <FaEdit className="text-secondary" onClick={() => openEditModal(role)}/>
                                        <FaTrash className="text-danger" onClick={() => handleDelete(role.roleId)}/>
                                    </div>
                                </div>
                                <div className="small text-body-secondary text-truncate">
                                    <FaAlignLeft className="me-2"/>{role.description || 'N/A'}
                                </div>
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

            {/* --- FAB (Mobile Only) --- */}
            <Button 
                className="position-fixed shadow-lg d-md-none d-flex align-items-center justify-content-center border-0"
                style={{ bottom: '30px', right: '30px', width: '65px', height: '65px', borderRadius: '50%', backgroundColor: THEME_COLOR, zIndex: 1040 }}
                onClick={openAddModal}
            >
                <FaPlus size={24} className="text-white" />
            </Button>

            {/* --- Modal --- */}
            <Modal show={showModal} onHide={() => setShowModal(false)} centered backdrop="static" contentClassName="bg-body rounded-4 border-0 shadow-lg">
                <Modal.Header closeButton className="border-secondary-subtle px-4">
                    <Modal.Title className="fw-bolder">{isEdit ? t('roles.edit_title', 'Edit Role') : t('roles.create_title', 'Create Role')}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body className="p-4">
                        <Form.Group className="mb-4 custom-input-wrapper">
                            <Form.Control 
                                className="custom-form-control text-uppercase" 
                                required 
                                value={formData.roleName} 
                                onChange={e => setFormData({...formData, roleName: e.target.value})} 
                                placeholder=" " 
                            />
                            <label className="custom-floating-label">{t('roles.label_name', 'Role Name')}*</label>
                            <Form.Text className="text-muted small mt-1 ps-2">
                                {t('roles.name_hint', 'Role name will be automatically capitalized.')}
                            </Form.Text>
                        </Form.Group>
                        <Form.Group className="custom-input-wrapper">
                            <Form.Control 
                                as="textarea" 
                                className="custom-form-control" 
                                style={{height: '100px', paddingTop: '28px'}} 
                                value={formData.description} 
                                onChange={e => setFormData({...formData, description: e.target.value})} 
                                placeholder=" " 
                            />
                            <label className="custom-floating-label">{t('roles.label_desc', 'Description')}</label>
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer className="border-0 px-4 pb-4">
                        <Button variant="outline-secondary" className="rounded-pill px-4" onClick={() => setShowModal(false)}>
                            {t('common.btn_cancel', 'Cancel')}
                        </Button>
                        <Button type="submit" style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} className="rounded-pill px-5 text-white fw-bold shadow-sm" disabled={submitting}>
                            {submitting ? <Spinner size="sm" animation="border" /> : (isEdit ? t('common.btn_update', 'Update') : t('common.btn_save', 'Save'))}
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

export default Roles;