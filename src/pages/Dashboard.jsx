import { useEffect, useState } from 'react';
import api from '../api/axiosConfig';
import { branchService } from '../api/branchService'; // 👉 IMPORTED THE SERVICE
import { Container, Card, Row, Col, Spinner, Alert, Modal, Form, Button, Dropdown, Badge } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FaPlus, FaMapMarkerAlt, FaBuilding, FaSignOutAlt, FaEdit, FaPhone, FaTrash, FaGlobeAsia } from 'react-icons/fa';

const THEME_COLOR = "#66cc66";

const Dashboard = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Modal States
    const [showBranchModal, setShowBranchModal] = useState(false);
    const [showEditCompanyModal, setShowEditCompanyModal] = useState(false);
    const [modalLoading, setModalLoading] = useState(false);

    // Form States
    const [newBranch, setNewBranch] = useState({ branchName: '', location: '', contactNumber: '' });
    const [editCompanyData, setEditCompanyData] = useState({ companyName: '', address: '', email: '', contactNumber: '' });

    const changeLanguage = (lng) => i18n.changeLanguage(lng);

    // ==========================================
    // BACKEND LOGIC
    // ==========================================
    const fetchData = async () => {
        try {
            const response = await api.get('/api/users/me'); 
            const userData = response.data;
            
            if (!userData.company) {
                navigate('/onboarding');
                return;
            }

            setUser(userData);
            
            if (userData.company) {
                localStorage.setItem('selectedCompanyId', userData.company.companyId);
                setEditCompanyData({
                    companyName: userData.company.companyName || '',
                    address: userData.company.address || '',
                    email: userData.company.email || '',
                    contactNumber: userData.company.contactNumber || ''
                });
            }
            setLoading(false);
        } catch (err) {
            setError(i18n.language === 'km' ? "បរាជ័យក្នុងការទាញយកទិន្នន័យ" : "Failed to load data.");
            setLoading(false);
        }
    };

    useEffect(() => {
        localStorage.removeItem('selectedBranchId');
        localStorage.removeItem('selectedBranchName');
        fetchData();
    }, []);

    const handleBranchClick = (branchId, branchName) => {
        localStorage.setItem('selectedBranchId', branchId);
        localStorage.setItem('selectedBranchName', branchName);
        navigate('/products');
    };

    const handleLogout = () => {
        localStorage.clear();
        navigate('/login');
    };

    const handleShowAddBranch = () => {
        setNewBranch({ branchName: '', location: '', contactNumber: '' });
        setShowBranchModal(true);
    };

    // 👉 UPDATED TO USE YOUR NEW BRANCH SERVICE
    const handleCreateBranch = async (e) => {
        e.preventDefault();
        setModalLoading(true);
        try {
            const payload = { ...newBranch, companyId: user.company.companyId };
            
            // Call the service instead of direct api
            await branchService.create(payload); 
            
            await fetchData(); 
            setShowBranchModal(false);
            setNewBranch({ branchName: '', location: '', contactNumber: '' }); // Clear the form!
        } catch (err) {
            console.error(err);
            alert(i18n.language === 'km' ? "បរាជ័យក្នុងការបង្កើតសាខា" : "Failed to create branch");
        } finally {
            setModalLoading(false);
        }
    };

    const handleEditCompany = async (e) => {
        e.preventDefault();
        setModalLoading(true);
        try {
            await api.put(`/api/companies/${user.company.companyId}`, editCompanyData);
            await fetchData();
            setShowEditCompanyModal(false);
        } catch (err) {
            alert(i18n.language === 'km' ? "បរាជ័យក្នុងការកែប្រែព័ត៌មានក្រុមហ៊ុន" : "Failed to edit company info");
        } finally {
            setModalLoading(false);
        }
    };

    const handleDeleteCompany = async () => {
        if (window.confirm(t('workspace.delete_confirm'))) {
            try {
                await api.delete(`/api/companies/${user.company.companyId}`);
                localStorage.clear();
                navigate('/onboarding');
            } catch (err) {
                alert(i18n.language === 'km' ? "មិនអាចលុបក្រុមហ៊ុនបានទេ" : "Cannot delete company");
            }
        }
    };

    // ==========================================
    // RENDER
    // ==========================================
    if (loading) return (
        <div className="d-flex justify-content-center align-items-center vh-100 bg-light">
            <Spinner animation="grow" style={{ color: THEME_COLOR }} />
        </div>
    );

    return (
        <div className="bg-light min-vh-100 pb-5 font-sans">
            
            {/* Top Navigation Bar */}
            <div className="bg-white shadow-sm py-3 px-4 mb-5 sticky-top z-3 border-bottom">
                <div className="container d-flex justify-content-between align-items-center max-w-6xl">
                    <div className="d-flex align-items-center gap-3">
                        <div className="bg-success bg-opacity-10 text-success p-2 rounded-3">
                            <FaBuilding size={24} />
                        </div>
                        <h4 className="fw-bolder text-dark kh-moul mb-0 m-0" style={{ letterSpacing: '-0.5px' }}>
                            {t('workspace.title')}
                        </h4>
                    </div>
                    
                    <div className="d-flex align-items-center gap-3">
                        {/* Language Switcher */}
                        <Dropdown align="end">
                            <Dropdown.Toggle variant="light" className="bg-transparent border-0 text-secondary rounded-pill d-flex align-items-center hover-bg-gray no-arrow transition-all">
                                <FaGlobeAsia className="me-2" size={18} />
                                <span className="small fw-bold d-none d-sm-inline">{i18n.language === 'km' ? 'ភាសាខ្មែរ' : 'English'}</span>
                            </Dropdown.Toggle>
                            <Dropdown.Menu className="shadow border-0 rounded-4 mt-2 py-2">
                                <Dropdown.Item onClick={() => changeLanguage('en')} className={`py-2 px-4 ${i18n.language === 'en' ? 'fw-bold text-success bg-success bg-opacity-10' : ''}`}>🇺🇸 English</Dropdown.Item>
                                <Dropdown.Item onClick={() => changeLanguage('km')} className={`py-2 px-4 ${i18n.language === 'km' ? 'fw-bold text-success bg-success bg-opacity-10' : ''}`}>🇰🇭 ខ្មែរ</Dropdown.Item>
                            </Dropdown.Menu>
                        </Dropdown>

                        <Button variant="outline-danger" className="rounded-pill px-4 fw-bold shadow-sm hover-lift d-flex align-items-center border-2" onClick={handleLogout}>
                            <FaSignOutAlt className="me-2" /> <span className="d-none d-sm-inline">{t('workspace.logout')}</span>
                        </Button>
                    </div>
                </div>
            </div>

            <Container className="max-w-6xl fade-in-up">
                
                {/* Welcome Message */}
                <div className="mb-4 text-center text-md-start">
                    <h2 className="fw-bolder text-dark mb-1">
                        {t('workspace.welcome', { name: user?.fullName })}
                    </h2>
                    <p className="text-secondary">{t('workspace.select_branch')}</p>
                </div>

                {error && <Alert variant="danger" className="rounded-4 border-0 shadow-sm d-flex align-items-center shake-anim"><i className="bi bi-exclamation-circle-fill me-3 fs-5"></i>{error}</Alert>}

                {/* --- Company Info Card --- */}
                {user?.company && (
                    <Card className="shadow-sm border-0 rounded-4 mb-5 overflow-hidden stagger-1 hover-lift-subtle">
                        <div style={{ height: '6px', backgroundColor: THEME_COLOR }}></div>
                        <Card.Body className="p-4 p-md-5">
                            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-start mb-4 gap-3">
                                <div className="d-flex align-items-center">
                                    <div className="bg-light p-3 rounded-circle me-3 border shadow-sm text-success">
                                        <FaBuilding size={28} />
                                    </div>
                                    <div>
                                        <h3 className="fw-bolder text-dark mb-1">{user.company.companyName}</h3>
                                        <Badge bg="success" className="rounded-pill px-3 py-1 fw-normal">{t('workspace.company_info')}</Badge>
                                    </div>
                                </div>
                                <div className="d-flex gap-2 w-100 w-md-auto">
                                    <Button variant="light" className="text-muted border rounded-pill px-4 fw-bold hover-bg-gray w-100 w-md-auto" onClick={() => setShowEditCompanyModal(true)}>
                                        <FaEdit className="me-2"/> {t('workspace.edit')}
                                    </Button>
                                    <Button variant="outline-danger" className="border-2 rounded-pill px-4 fw-bold w-100 w-md-auto" onClick={handleDeleteCompany}>
                                        <FaTrash className="me-2"/> {t('workspace.delete')}
                                    </Button>
                                </div>
                            </div>

                            <Row className="g-4 mt-2">
                                <Col md={4}>
                                    <div className="p-3 bg-light rounded-4 border border-light transition-all hover-border-theme h-100">
                                        <label className="text-muted small fw-bold text-uppercase mb-1">{t('workspace.email')}</label>
                                        <p className="mb-0 fw-semibold text-dark fs-5">{user.company.email || 'N/A'}</p>
                                    </div>
                                </Col>
                                <Col md={4}>
                                    <div className="p-3 bg-light rounded-4 border border-light transition-all hover-border-theme h-100">
                                        <label className="text-muted small fw-bold text-uppercase mb-1">{t('workspace.contact')}</label>
                                        <p className="mb-0 fw-semibold text-dark fs-5">{user.company.contactNumber || 'N/A'}</p>
                                    </div>
                                </Col>
                                <Col md={4}>
                                    <div className="p-3 bg-light rounded-4 border border-light transition-all hover-border-theme h-100">
                                        <label className="text-muted small fw-bold text-uppercase mb-1">{t('workspace.address')}</label>
                                        <p className="mb-0 fw-semibold text-dark fs-5">{user.company.address || 'N/A'}</p>
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>
                )}

                {/* --- Branches Grid --- */}
                <div className="d-flex justify-content-between align-items-center mb-4 stagger-2 mt-5">
                    <h4 className="fw-bolder text-dark d-flex align-items-center mb-0">
                        <FaMapMarkerAlt className="me-3 text-success" size={24} /> {t('workspace.select_branch')}
                    </h4>
                </div>
                
                <Row className="g-4 stagger-3">
                    {user?.branches?.map((branch) => (
                        <Col xs={12} sm={6} lg={4} key={branch.branchId}>
                            <Card 
                                className="border-0 shadow-sm h-100 branch-card cursor-pointer" 
                                style={{ borderRadius: '20px' }}
                                onClick={() => handleBranchClick(branch.branchId, branch.branchName)}
                            >
                                <Card.Body className="p-4 text-center d-flex flex-column align-items-center justify-content-center">
                                    <div className="icon-wrapper bg-success bg-opacity-10 text-success rounded-circle mb-3 d-flex align-items-center justify-content-center transition-all" style={{ width: '65px', height: '65px' }}>
                                        <FaMapMarkerAlt size={26} />
                                    </div>
                                    <h5 className="fw-bolder mb-1 text-dark fs-4">{branch.branchName}</h5>
                                    <p className="text-muted small mb-4 px-2">{branch.location}</p>
                                    <div className="mt-auto w-100">
                                        <div className="d-inline-flex justify-content-center align-items-center text-secondary small bg-light rounded-pill py-2 px-4 border transition-all contact-badge">
                                            <FaPhone size={12} className="me-2 text-success"/> {branch.contactNumber || t('workspace.no_contact')}
                                        </div>
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>
                    ))}
                    
                    {/* Add Branch Button Card */}
                    <Col xs={12} sm={6} lg={4}>
                        <Card 
                            className="h-100 d-flex align-items-center justify-content-center bg-transparent add-branch-btn cursor-pointer" 
                            style={{ minHeight: '260px', border: '2px dashed #cbd5e1', borderRadius: '20px' }}
                            onClick={handleShowAddBranch} 
                        >
                            <div className="text-center text-muted transition-all add-content">
                                <div className="bg-white shadow-sm rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3 add-icon" style={{width: '60px', height: '60px'}}>
                                    <FaPlus size={24} className="text-success" />
                                </div>
                                <h5 className="m-0 fw-bold">{t('workspace.add_branch')}</h5>
                            </div>
                        </Card>
                    </Col>
                </Row>
            </Container>

            {/* ==========================================
                MODALS (With Floating Labels)
            ========================================== */}

            {/* Modal: Add Branch */}
            <Modal show={showBranchModal} onHide={() => setShowBranchModal(false)} centered backdrop="static" contentClassName="rounded-4 border-0 shadow-lg">
                <Modal.Header closeButton className="border-0 px-4 pt-4 pb-0">
                    <Modal.Title className="fw-bolder fs-4 text-dark">{t('workspace.modal_add_branch')}</Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-4">
                    <Form onSubmit={handleCreateBranch} autoComplete="off">
                        
                        <div className="modal-input-wrapper">
                            <Form.Control type="text" className="modal-input" placeholder=" " required value={newBranch.branchName} onChange={(e) => setNewBranch({...newBranch, branchName: e.target.value})} />
                            <label className="modal-label">{t('workspace.branch_name')}</label>
                        </div>
                        
                        <div className="modal-input-wrapper">
                            <Form.Control type="text" className="modal-input" placeholder=" " required value={newBranch.location} onChange={(e) => setNewBranch({...newBranch, location: e.target.value})} />
                            <label className="modal-label">{t('workspace.location')}</label>
                        </div>
                        
                        <div className="modal-input-wrapper">
                            <Form.Control type="text" className="modal-input" placeholder=" " required value={newBranch.contactNumber} onChange={(e) => setNewBranch({...newBranch, contactNumber: e.target.value})} />
                            <label className="modal-label">{t('workspace.contact')}</label>
                        </div>

                        <Button variant="success" type="submit" className="w-100 fw-bold py-3 rounded-pill shadow-sm custom-bg-theme border-0 mt-2" disabled={modalLoading}>
                            {modalLoading ? <><Spinner size="sm" className="me-2"/>{t('workspace.btn_creating')}</> : t('workspace.btn_create')}
                        </Button>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* Modal: Edit Company */}
            <Modal show={showEditCompanyModal} onHide={() => setShowEditCompanyModal(false)} centered backdrop="static" contentClassName="rounded-4 border-0 shadow-lg">
                <Modal.Header closeButton className="border-0 px-4 pt-4 pb-0">
                    <Modal.Title className="fw-bolder fs-4 text-dark">{t('workspace.modal_edit_company')}</Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-4">
                    <Form onSubmit={handleEditCompany} autoComplete="off">
                        
                        <div className="modal-input-wrapper">
                            <Form.Control type="text" className="modal-input" placeholder=" " required value={editCompanyData.companyName} onChange={(e) => setEditCompanyData({...editCompanyData, companyName: e.target.value})} />
                            <label className="modal-label">{t('workspace.company_name')}</label>
                        </div>
                        
                        <div className="modal-input-wrapper">
                            <Form.Control type="text" className="modal-input" placeholder=" " required value={editCompanyData.address} onChange={(e) => setEditCompanyData({...editCompanyData, address: e.target.value})} />
                            <label className="modal-label">{t('workspace.address')}</label>
                        </div>
                        
                        <div className="modal-input-wrapper">
                            <Form.Control type="email" className="modal-input" placeholder=" " required value={editCompanyData.email} onChange={(e) => setEditCompanyData({...editCompanyData, email: e.target.value})} />
                            <label className="modal-label">{t('workspace.email')}</label>
                        </div>

                        <div className="modal-input-wrapper">
                            <Form.Control type="text" className="modal-input" placeholder=" " required value={editCompanyData.contactNumber} onChange={(e) => setEditCompanyData({...editCompanyData, contactNumber: e.target.value})} />
                            <label className="modal-label">{t('workspace.contact')}</label>
                        </div>

                        <Button variant="success" type="submit" className="w-100 fw-bold py-3 rounded-pill shadow-sm custom-bg-theme border-0 mt-2" disabled={modalLoading}>
                            {modalLoading ? <><Spinner size="sm" className="me-2"/>...</> : t('workspace.btn_save')}
                        </Button>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* =========================================
                CUSTOM STYLES (Animations & Cards)
            ========================================== */}
            <style>{`
                .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                .font-sans { font-family: 'Inter', sans-serif; }
                .max-w-6xl { max-width: 1200px; margin: 0 auto; }
                .cursor-pointer { cursor: pointer; }
                
                .custom-bg-theme { background-color: ${THEME_COLOR} !important; color: white; }
                .custom-bg-theme:hover:not(:disabled) { background-color: #55b355 !important; }
                .hover-bg-gray:hover { background-color: #f3f4f6 !important; }
                .hover-border-theme:hover { border-color: ${THEME_COLOR} !important; }
                .no-arrow::after { display: none !important; }

                /* Branch Card Interactions */
                .branch-card { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); border: 2px solid transparent !important; }
                .branch-card:hover { 
                    transform: translateY(-8px); 
                    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04) !important; 
                    border-color: rgba(102, 204, 102, 0.3) !important; 
                }
                .branch-card:hover .icon-wrapper { background-color: ${THEME_COLOR} !important; color: white !important; transform: scale(1.1); }
                .branch-card:hover .contact-badge { background-color: #f0fdf4 !important; border-color: #bbf7d0 !important; }
                
                /* Add Branch Button Interactions */
                .add-branch-btn { transition: all 0.3s ease; }
                .add-branch-btn:hover { border-color: ${THEME_COLOR} !important; background-color: rgba(102, 204, 102, 0.05) !important; }
                .add-branch-btn:hover .add-icon { background-color: ${THEME_COLOR} !important; color: white !important; transform: scale(1.1); }
                .add-branch-btn:hover .add-content { color: ${THEME_COLOR} !important; }

                /* Button Lifts */
                .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1); }
                .hover-lift:hover { transform: translateY(-2px); }
                .hover-lift-subtle { transition: transform 0.3s ease; }
                .hover-lift-subtle:hover { transform: translateY(-4px); }

                /* CSS-Only Floating Labels for Modals */
                .modal-input-wrapper { position: relative; margin-bottom: 1.2rem; }
                .modal-input { 
                    height: 56px; padding: 22px 16px 6px; border-radius: 12px; 
                    background: #f8fafc; border: 2px solid transparent; width: 100%; 
                    transition: all 0.2s ease; font-size: 1rem; color: #1f2937; box-shadow: none !important;
                }
                .modal-input:focus { background: #fff; border-color: ${THEME_COLOR}; outline: none; box-shadow: 0 4px 15px rgba(102,204,102,0.15) !important; }
                .modal-label { 
                    position: absolute; left: 16px; top: 50%; transform: translateY(-50%); 
                    color: #94a3b8; pointer-events: none; transition: all 0.2s ease; margin: 0; 
                }
                .modal-input:focus ~ .modal-label, .modal-input:not(:placeholder-shown) ~ .modal-label { 
                    top: 14px; font-size: 0.75rem; font-weight: 700; color: ${THEME_COLOR}; 
                }

                /* Animations */
                @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
                .fade-in-up { opacity: 0; animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .shake-anim { animation: shake 0.4s ease-in-out; }
                .stagger-1 { animation-delay: 0.1s; }
                .stagger-2 { animation-delay: 0.2s; }
                .stagger-3 { animation-delay: 0.3s; }
            `}</style>
        </div>
    );
};

export default Dashboard;