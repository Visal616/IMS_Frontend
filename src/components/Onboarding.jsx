import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axiosConfig'; 
import { Container, Card, Form, Button, Alert, Spinner, Dropdown, Image } from 'react-bootstrap';
import { FaBuilding, FaMapMarkerAlt, FaGlobeAsia, FaCheck, FaArrowRight } from 'react-icons/fa';
import logo from '../assets/logo.jpg';
import bgImage from '../assets/bgImage.jpg';

const THEME_COLOR = "#66cc66";

const Onboarding = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    
    // ==========================================
    // BACKEND STATE (UNTOUCHED)
    // ==========================================
    const [step, setStep] = useState(1); 
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const [companyData, setCompanyData] = useState({ companyName: '', address: '', email: '', contactNumber: '' });
    const [branchData, setBranchData] = useState({ branchName: '', location: '', contactNumber: '' });

    useEffect(() => {
        const checkUser = async () => {
            try {
                const response = await api.get('/api/users/me');
                if (response.data.company) {
                    navigate('/dashboard');
                }
            } catch (err) {
                console.error("Auth check failed", err);
            }
        };
        checkUser();
    }, [navigate]);

    const changeLanguage = (lng) => i18n.changeLanguage(lng);

    // ==========================================
    // BACKEND LOGIC (UNTOUCHED)
    // ==========================================
    const handleCompanySubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        try {
            await api.post('/api/setup/company', companyData);
            setStep(2); 
        } catch (err) {
            setError(i18n.language === 'km' ? "បរាជ័យក្នុងការបង្កើតក្រុមហ៊ុន" : "Failed to create Company.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleBranchSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        try {
            await api.post('/api/setup/branch', branchData);
            window.location.href = '/dashboard'; 
        } catch (err) {
            setError(i18n.language === 'km' ? "បរាជ័យក្នុងការបង្កើតសាខា" : "Failed to create Branch.");
        } finally {
            setIsLoading(false);
        }
    };

    // ==========================================
    // RENDER
    // ==========================================
    return (
        <div className="vh-100 vw-100 overflow-hidden position-relative d-flex align-items-center justify-content-center bg-light font-sans">
            
            {/* Animated Background */}
            <div 
                className="position-absolute top-0 start-0 w-100 h-100 bg-image-pan"
                style={{
                    backgroundImage: `url(${bgImage})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    filter: 'blur(8px) brightness(0.8)',
                    zIndex: 0
                }}
            />
            <div className="position-absolute top-0 start-0 w-100 h-100 bg-dark bg-opacity-50" style={{ zIndex: 1 }} />

            {/* Language Switcher */}
            <div className="position-absolute top-0 end-0 p-4 fade-in-down" style={{ zIndex: 10 }}>
                <Dropdown align="end">
                    <Dropdown.Toggle variant="dark" className="bg-white bg-opacity-10 border-0 text-white rounded-pill px-3 py-2 d-flex align-items-center hover-bg-light no-arrow backdrop-blur transition-all">
                        <FaGlobeAsia className="me-2" size={18} />
                        <span className="small fw-bold">{i18n.language === 'km' ? 'ភាសាខ្មែរ' : 'English'}</span>
                    </Dropdown.Toggle>
                    <Dropdown.Menu className="shadow-lg border-0 rounded-4 mt-2 py-2">
                        <Dropdown.Item onClick={() => changeLanguage('en')} className={`py-2 px-4 ${i18n.language === 'en' ? 'fw-bold text-success bg-success bg-opacity-10' : ''}`}>🇺🇸 English</Dropdown.Item>
                        <Dropdown.Item onClick={() => changeLanguage('km')} className={`py-2 px-4 ${i18n.language === 'km' ? 'fw-bold text-success bg-success bg-opacity-10' : ''}`}>🇰🇭 ខ្មែរ</Dropdown.Item>
                    </Dropdown.Menu>
                </Dropdown>
            </div>

            <Container style={{ maxWidth: '600px', zIndex: 2 }} className="fade-in-up">
                
                <div className="text-center mb-4 text-white">
                    <Image src={logo} style={{ width: '60px', height: '60px', objectFit: 'contain' }} className="rounded-4 shadow-sm mb-3 bg-white p-1" />
                    <h2 className="fw-bolder kh-moul mb-2">{t('onboarding.title')}</h2>
                    <p className="opacity-75">{t('onboarding.subtitle')}</p>
                </div>
                
                <Card className="glass-card shadow-lg border-0 rounded-4 overflow-hidden">
                    <Card.Body className="p-4 p-md-5">
                        
                        {/* Custom Stepper */}
                        <div className="d-flex justify-content-between align-items-center mb-5 position-relative px-4">
                            <div className="position-absolute top-50 start-0 w-100" style={{ height: '2px', backgroundColor: '#e2e8f0', transform: 'translateY(-50%)', zIndex: 0 }}></div>
                            <div className="position-absolute top-50 start-0 transition-all" style={{ height: '2px', backgroundColor: THEME_COLOR, width: step === 2 ? '100%' : '0%', transform: 'translateY(-50%)', zIndex: 0 }}></div>
                            
                            <div className="position-relative z-1 d-flex flex-column align-items-center bg-white px-2">
                                <div className={`rounded-circle d-flex align-items-center justify-content-center fw-bold transition-all ${step >= 1 ? 'bg-success text-white shadow-sm' : 'bg-light text-muted'}`} style={{ width: '40px', height: '40px' }}>
                                    {step > 1 ? <FaCheck /> : "1"}
                                </div>
                                <span className={`small fw-bold mt-2 position-absolute text-nowrap ${step >= 1 ? 'text-success' : 'text-muted'}`} style={{ top: '40px' }}>{t('onboarding.step_1')}</span>
                            </div>
                            
                            <div className="position-relative z-1 d-flex flex-column align-items-center bg-white px-2">
                                <div className={`rounded-circle d-flex align-items-center justify-content-center fw-bold transition-all ${step === 2 ? 'bg-success text-white shadow-sm' : 'bg-light text-muted border'}`} style={{ width: '40px', height: '40px' }}>
                                    2
                                </div>
                                <span className={`small fw-bold mt-2 position-absolute text-nowrap ${step === 2 ? 'text-success' : 'text-muted'}`} style={{ top: '40px' }}>{t('onboarding.step_2')}</span>
                            </div>
                        </div>

                        {error && <Alert variant="danger" className="border-0 bg-danger bg-opacity-10 text-danger rounded-4 py-3 d-flex align-items-center shake-anim"><i className="bi bi-exclamation-triangle-fill me-3 fs-5"></i><span className="fw-medium small">{error}</span></Alert>}

                        {step === 1 ? (
                            /* --- STEP 1: COMPANY FORM --- */
                            <div className="slide-in-right">
                                <div className="d-flex align-items-center mb-4">
                                    <div className="bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center me-3" style={{width:'50px', height:'50px'}}>
                                        <FaBuilding size={20}/>
                                    </div>
                                    <h4 className="fw-bolder text-dark mb-0">{t('onboarding.company_title')}</h4>
                                </div>
                                
                                <Form onSubmit={handleCompanySubmit} autoComplete="off">
                                    <div className="custom-input-wrapper mb-3 stagger-1">
                                        <Form.Control 
                                            name="setup_comp_name" 
                                            className="custom-form-control"
                                            required 
                                            value={companyData.companyName}
                                            onChange={e => setCompanyData({...companyData, companyName: e.target.value})} 
                                            placeholder=" " 
                                        />
                                        <label className="custom-floating-label">{t('onboarding.comp_name')} (e.g., Angkor Construction & Import)</label>
                                    </div>
                                    
                                    <div className="custom-input-wrapper mb-3 stagger-2">
                                        <Form.Control 
                                            name="setup_comp_address" 
                                            className="custom-form-control"
                                            required 
                                            value={companyData.address}
                                            onChange={e => setCompanyData({...companyData, address: e.target.value})} 
                                            placeholder=" "
                                        />
                                        <label className="custom-floating-label">{t('onboarding.comp_address')}</label>
                                    </div>

                                    <div className="custom-input-wrapper mb-3 stagger-3">
                                        <Form.Control 
                                            name="setup_comp_email" 
                                            type="email" 
                                            className="custom-form-control"
                                            required 
                                            value={companyData.email}
                                            onChange={e => setCompanyData({...companyData, email: e.target.value})} 
                                            placeholder=" "
                                        />
                                        <label className="custom-floating-label">{t('onboarding.comp_email')}</label>
                                    </div>

                                    <div className="custom-input-wrapper mb-4 stagger-4">
                                        <Form.Control 
                                            name="setup_comp_phone" 
                                            className="custom-form-control"
                                            required 
                                            value={companyData.contactNumber}
                                            onChange={e => setCompanyData({...companyData, contactNumber: e.target.value})} 
                                            placeholder=" "
                                        />
                                        <label className="custom-floating-label">{t('onboarding.comp_phone')}</label>
                                    </div>

                                    <Button type="submit" className="w-100 fw-bold py-3 rounded-pill border-0 shadow-sm hover-lift custom-bg-theme d-flex align-items-center justify-content-center stagger-5" disabled={isLoading}>
                                        {isLoading ? <Spinner size="sm" animation="border" className="me-2"/> : null}
                                        {isLoading ? t('onboarding.btn_processing') : <>{t('onboarding.btn_next')} <FaArrowRight className="ms-2" /></>}
                                    </Button>
                                </Form>
                            </div>
                        ) : (
                            /* --- STEP 2: BRANCH FORM --- */
                            <div className="slide-in-right">
                                <div className="d-flex align-items-center mb-4">
                                    <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center me-3" style={{width:'50px', height:'50px'}}>
                                        <FaMapMarkerAlt size={20}/>
                                    </div>
                                    <h4 className="fw-bolder text-dark mb-0">{t('onboarding.branch_title')}</h4>
                                </div>

                                <Form onSubmit={handleBranchSubmit} autoComplete="off">
                                    <div className="custom-input-wrapper mb-3 stagger-1">
                                        <Form.Control 
                                            name="setup_branch_name" 
                                            className="custom-form-control"
                                            required 
                                            value={branchData.branchName}
                                            onChange={e => setBranchData({...branchData, branchName: e.target.value})} 
                                            placeholder=" " 
                                        />
                                        <label className="custom-floating-label">{t('onboarding.branch_name')} (e.g., Phnom Penh Main Warehouse)</label>
                                    </div>

                                    <div className="custom-input-wrapper mb-3 stagger-2">
                                        <Form.Control 
                                            name="setup_branch_location" 
                                            className="custom-form-control"
                                            required 
                                            value={branchData.location}
                                            onChange={e => setBranchData({...branchData, location: e.target.value})} 
                                            placeholder=" "
                                        />
                                        <label className="custom-floating-label">{t('onboarding.branch_loc')}</label>
                                    </div>

                                    <div className="custom-input-wrapper mb-4 stagger-3">
                                        <Form.Control 
                                            name="setup_branch_phone" 
                                            className="custom-form-control"
                                            required 
                                            value={branchData.contactNumber}
                                            onChange={e => setBranchData({...branchData, contactNumber: e.target.value})} 
                                            placeholder=" "
                                        />
                                        <label className="custom-floating-label">{t('onboarding.branch_phone')}</label>
                                    </div>

                                    <div className="d-flex gap-3 stagger-4">
                                        <Button variant="light" className="fw-bold py-3 rounded-pill border shadow-sm w-25" onClick={() => setStep(1)} disabled={isLoading}>
                                            Back
                                        </Button>
                                        <Button type="submit" variant="primary" className="fw-bold py-3 rounded-pill border-0 shadow-sm hover-lift flex-grow-1" disabled={isLoading}>
                                            {isLoading ? <Spinner size="sm" animation="border" className="me-2"/> : <FaCheck className="me-2"/>}
                                            {isLoading ? t('onboarding.btn_processing') : t('onboarding.btn_finish')}
                                        </Button>
                                    </div>
                                </Form>
                            </div>
                        )}
                    </Card.Body>
                </Card>
            </Container>

            {/* =========================================
                CUSTOM STYLES
            ========================================== */}
            <style>{`
                .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                .font-sans { font-family: 'Inter', sans-serif; }
                
                .custom-bg-theme { background-color: ${THEME_COLOR} !important; color: white; }
                .custom-bg-theme:hover:not(:disabled) { background-color: #55b355 !important; }
                
                /* Glassmorphism setup for focus mode */
                .glass-card {
                    background: rgba(255, 255, 255, 0.95);
                    backdrop-filter: blur(16px);
                    -webkit-backdrop-filter: blur(16px);
                }
                .backdrop-blur { backdrop-filter: blur(8px); }
                .hover-bg-light:hover { background-color: rgba(255,255,255,0.2) !important; }
                .no-arrow::after { display: none !important; }

                /* Background Ken Burns Pan Animation */
                .bg-image-pan { animation: panBg 30s linear infinite alternate; }
                @keyframes panBg { 0% { transform: scale(1.05); } 100% { transform: scale(1.15) translate(-2%, 2%); } }

                /* --- CUSTOM INPUT FIELDS WITH FLOATING LABELS --- */
                .custom-input-wrapper { position: relative; width: 100%; }
                .custom-form-control {
                    width: 100%; height: 60px; padding: 24px 20px 8px 20px !important;
                    background-color: #f8fafc; border: 2px solid transparent; border-radius: 12px;
                    font-size: 1rem; color: #1f2937; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); box-shadow: none !important;
                }
                .custom-form-control:focus { background-color: #ffffff; border-color: ${THEME_COLOR}; box-shadow: 0 4px 20px rgba(102, 204, 102, 0.15) !important; }
                
                .custom-floating-label {
                    position: absolute; left: 20px; top: 50%; transform: translateY(-50%);
                    color: #94a3b8; font-size: 1rem; pointer-events: none; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                    z-index: 4; margin: 0;
                }
                .custom-input-wrapper.active .custom-floating-label,
                .custom-form-control:focus ~ .custom-floating-label,
                .custom-form-control:not(:placeholder-shown) ~ .custom-floating-label {
                    top: 16px; font-size: 0.75rem; font-weight: 700; color: ${THEME_COLOR};
                }

                /* Buttons & Interactions */
                .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s; }
                .hover-lift:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.1) !important; }

                /* Animations */
                @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes fadeInDown { from { opacity: 0; transform: translateY(-20px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes slideInRight { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
                @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }

                .fade-in-up { opacity: 0; animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .fade-in-down { opacity: 0; animation: fadeInDown 0.6s ease-out forwards; }
                .slide-in-right { animation: slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .shake-anim { animation: shake 0.4s ease-in-out; }

                .stagger-1 { animation-delay: 0.1s; }
                .stagger-2 { animation-delay: 0.2s; }
                .stagger-3 { animation-delay: 0.3s; }
                .stagger-4 { animation-delay: 0.4s; }
                .stagger-5 { animation-delay: 0.5s; }
            `}</style>
        </div>
    );
};

export default Onboarding;