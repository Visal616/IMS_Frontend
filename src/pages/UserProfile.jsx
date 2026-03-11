import { useEffect, useState, useRef, useCallback } from 'react';
import { Container, Card, Row, Col, Badge, Spinner, Button, Image, Modal, Form, Alert, ListGroup } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import Cropper from 'react-easy-crop';
import { 
    FaBuilding, FaMapMarkerAlt, FaCheckCircle, FaShieldAlt, FaKey, FaQrcode, 
    FaLockOpen, FaExclamationTriangle, FaEnvelope, FaInfoCircle, FaPhone, 
    FaMap, FaCamera, FaUserAlt, FaCog, FaMoon, FaSun, FaGlobeAsia, FaIdBadge, FaEdit, FaSave, FaTimes, FaBell
} from 'react-icons/fa';
import api from '../api/axiosConfig';

const THEME_COLOR = "#66cc66";
const IMAGE_BASE_URL = 'http://localhost:8080/uploads/';

// --- Utility function to extract the cropped image as a File ---
const getCroppedImg = async (imageSrc, pixelCrop, fileName = 'profile-crop.jpg') => {
    const image = await new Promise((resolve, reject) => {
        const img = new window.Image();
        img.addEventListener('load', () => resolve(img));
        img.addEventListener('error', (err) => reject(err));
        img.src = imageSrc;
    });
    const canvas = document.createElement('canvas');
    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height);
    
    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            if (!blob) return;
            blob.name = fileName;
            const file = new File([blob], fileName, { type: 'image/jpeg' });
            resolve(file);
        }, 'image/jpeg');
    });
};

const UserProfile = () => {
    const { t, i18n } = useTranslation();
    const { user, refreshUser } = useAuth(); 
    const currentBranchId = localStorage.getItem('selectedBranchId');
    const fileInputRef = useRef(null);

    // --- UI States ---
    const [activeTab, setActiveTab] = useState('user'); 
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [darkMode, setDarkMode] = useState(false); 
    const [emailNotifications, setEmailNotifications] = useState(true);

    // --- 2FA States ---
    const [is2FAEnabled, setIs2FAEnabled] = useState(false);
    const [showSetupModal, setShowSetupModal] = useState(false);
    const [showDisableModal, setShowDisableModal] = useState(false);
    const [showPassModal, setShowPassModal] = useState(false);
    const [qrData, setQrData] = useState({ secret: '', url: '' });
    const [otp, setOtp] = useState('');
    const [passData, setPassData] = useState({ newPassword: '', confirmPassword: '', code: '' });
    
    // --- Image Cropper States ---
    const [showCropModal, setShowCropModal] = useState(false);
    const [imageSrc, setImageSrc] = useState(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

    // --- Edit Mode States ---
    const [isEditingUser, setIsEditingUser] = useState(false);
    const [userDataForm, setUserDataForm] = useState({ fullName: '', phoneNumber: '' });

    const [isEditingCompany, setIsEditingCompany] = useState(false);
    const [companyDataForm, setCompanyDataForm] = useState({ companyName: '', email: '', address: '', contactNumber: '' });

    const [animateTab, setAnimateTab] = useState(false);

    // Initialize forms when user data loads
    useEffect(() => {
        if (user) {
            setIs2FAEnabled(user.twoFactorEnabled === true);
            setUserDataForm({ fullName: user.fullName || '', phoneNumber: user.phoneNumber || '' });
            if (user.company) {
                setCompanyDataForm({
                    companyName: user.company.companyName || '',
                    email: user.company.email || '',
                    address: user.company.address || '',
                    contactNumber: user.company.contactNumber || user.company.phoneNumber || ''
                });
            }
        }
    }, [user]);

    const handleTabChange = (tab) => {
        setAnimateTab(true);
        setActiveTab(tab);
        setTimeout(() => setAnimateTab(false), 400); 
    };

    const changeLanguage = (lng) => i18n.changeLanguage(lng);

    // ==========================================
    // IMAGE CROP & UPLOAD HANDLERS
    // ==========================================
    const handleImageClick = () => fileInputRef.current.click();

    const handleFileChange = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            setError("File is too large. Max 5MB.");
            return;
        }

        const reader = new FileReader();
        reader.addEventListener('load', () => {
            setImageSrc(reader.result);
            setShowCropModal(true);
        });
        reader.readAsDataURL(file);
        
        event.target.value = null; 
    };

    const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const handleCropSave = async () => {
        try {
            setUploading(true);
            const croppedFile = await getCroppedImg(imageSrc, croppedAreaPixels);
            
            const formData = new FormData();
            formData.append('file', croppedFile);

            // 1. Upload the image
            const uploadResponse = await api.post(`/api/users/upload-image`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const uploadedFilename = uploadResponse.data.imageUrl;

            // 2. Fetch the RAW database entity for this user to bypass DTO shape errors
            const rawUserResponse = await api.get(`/api/users/${user.userId}`);
            const rawUser = rawUserResponse.data;

            // 3. Assign the new filename to the raw entity and save
            const payload = { ...rawUser, profileImageUrl: uploadedFilename };
            await api.put(`/api/users/${user.userId}`, payload);

            // 4. Refresh Context 
            await refreshUser();

            setSuccessMsg("Profile image updated successfully!");
            setShowCropModal(false);
            
        } catch (e) {
            console.error("Upload Error:", e);
            setError("Failed to save cropped image. Please check console.");
        } finally {
            setUploading(false);
        }
    };

    // ==========================================
    // UPDATE HANDLERS
    // ==========================================
    const handleUpdateUser = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            // Fetch raw user entity to ensure the 'role' object is structured correctly for the PUT mapping
            const rawUserResponse = await api.get(`/api/users/${user.userId}`);
            const rawUser = rawUserResponse.data;

            const payload = { 
                ...rawUser, 
                fullName: userDataForm.fullName, 
                phoneNumber: userDataForm.phoneNumber 
            };
            
            await api.put(`/api/users/${user.userId}`, payload);
            
            await refreshUser();
            
            setSuccessMsg("User profile updated successfully!");
            setIsEditingUser(false);
        } catch (err) {
            console.error("Update User Error:", err);
            setError("Failed to update user profile.");
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateCompany = async (e) => {
        e.preventDefault();
        if (!user.company) return;
        setLoading(true);
        try {
            // Fetch raw user to extract proper company entity structure
            const rawUserResponse = await api.get(`/api/users/${user.userId}`);
            const rawCompany = rawUserResponse.data.company || user.company;

            const payload = { ...rawCompany, ...companyDataForm };
            await api.put(`/api/companies/${payload.companyId}`, payload);
            
            await refreshUser();
            
            setSuccessMsg("Company details updated successfully!");
            setIsEditingCompany(false);
        } catch (err) {
            console.error("Update Company Error:", err);
            setError("Failed to update company details.");
        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // 2FA HANDLERS
    // ==========================================
    const handleStartSetup = async () => {
        setLoading(true);
        try {
            const res = await api.post(`/auth/setup-2fa?email=${user.email}`);
            setQrData({ secret: res.data.secret, url: res.data.qrCodeUri });
            setShowSetupModal(true);
            setError('');
        } catch (e) {
            setError("Could not generate setup data. Try again.");
        } finally { setLoading(false); }
    };

    const handleActivateAndStore = async () => {
        try {
            await api.post('/auth/activate-2fa', { email: user.email, secret: qrData.secret, code: otp });
            setShowSetupModal(false); setOtp('');
            setSuccessMsg("Two-Factor Authentication activated successfully!");
            await refreshUser(); 
        } catch (e) { setError("Invalid verification code. Setup failed."); }
    };

    const handleConfirmDisable = async () => {
        try {
            await api.post('/auth/disable-2fa', { email: user.email, code: otp });
            setShowDisableModal(false); setOtp('');
            setSuccessMsg("Security updated: 2FA has been disabled.");
            await refreshUser();
        } catch (e) { setError("Incorrect code. 2FA remains active."); }
    };

    const handleUpdatePassword = async (e) => {
        e.preventDefault();
        if (passData.newPassword !== passData.confirmPassword) { setError("Passwords do not match."); return; }
        try {
            await api.post('/auth/reset-password-2fa', { email: user.email, code: passData.code, newPassword: passData.newPassword });
            setShowPassModal(false);
            setSuccessMsg("Password updated successfully!");
            setPassData({ newPassword: '', confirmPassword: '', code: '' });
        } catch (e) { setError("Update failed. Verify your 2FA code."); }
    };

    if (!user) return <div className="vh-100 d-flex align-items-center justify-content-center"><Spinner animation="grow" style={{ color: THEME_COLOR }} /></div>;

    const profileImage = user.profileImageUrl ? `${IMAGE_BASE_URL}${user.profileImageUrl}` : `https://ui-avatars.com/api/?name=${user.fullName}&background=66cc66&color=fff&size=128`;
    const userRole = typeof user.role === 'string' ? user.role : (user.role?.roleName || 'STAFF');
    const isAdmin = userRole === 'ADMIN';

    return (
        <div className="bg-light bg-opacity-50 min-vh-100 pb-5 pt-3 font-sans">
            <div className="position-absolute top-0 start-50 translate-middle-x" style={{ width: '80%', height: '300px', background: `radial-gradient(ellipse at top, ${THEME_COLOR}20 0%, transparent 70%)`, zIndex: 0, pointerEvents: 'none' }}></div>

            <Container className="max-w-7xl position-relative z-1 fade-in-up mt-4">
                
                <div className="d-flex justify-content-between align-items-end mb-4">
                    <div>
                        <h2 className="fw-bolder mb-1 text-dark kh-moul" style={{ letterSpacing: '-0.5px' }}>{t('profile.title') || 'Account Settings'}</h2>
                        <p className="text-secondary mb-0">{t('profile.subtitle') || 'Manage your profile and preferences'}</p>
                    </div>
                </div>

                {error && <Alert variant="danger" dismissible onClose={() => setError('')} className="border-0 shadow-sm rounded-4 d-flex align-items-center mb-4 shake-anim"><FaExclamationTriangle className="me-3 fs-5"/> {error}</Alert>}
                {successMsg && <Alert variant="success" dismissible onClose={() => setSuccessMsg('')} className="border-0 shadow-sm rounded-4 d-flex align-items-center mb-4"><FaCheckCircle className="me-3 fs-5"/> {successMsg}</Alert>}

                <Row className="g-4 g-lg-5">
                    
                    {/* --- SIDEBAR NAVIGATION --- */}
                    <Col lg={4} xl={3}>
                        <Card className="border-0 shadow-sm rounded-4 mb-4 overflow-hidden bg-white text-center">
                            <div className="position-relative" style={{ height: '100px', background: `linear-gradient(135deg, ${THEME_COLOR}, #3b82f6)` }}>
                                <svg className="position-absolute bottom-0 w-100 opacity-25" viewBox="0 0 1440 320" style={{ left: 0 }}>
                                    <path fill="#ffffff" fillOpacity="1" d="M0,160L48,170.7C96,181,192,203,288,197.3C384,192,480,160,576,133.3C672,107,768,85,864,106.7C960,128,1056,192,1152,197.3C1248,203,1344,149,1392,122.7L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                                </svg>
                            </div>
                            
                            <Card.Body className="position-relative pt-0 pb-4">
                                <div className="position-relative d-inline-block group-hover-avatar mt-n5 mb-3" style={{ zIndex: 5 }}>
                                    <div 
                                        className="rounded-circle border border-4 border-white shadow-sm overflow-hidden position-relative bg-white d-flex align-items-center justify-content-center mx-auto transition-transform hover-scale"
                                        style={{ width: '110px', height: '110px', cursor: 'pointer' }}
                                        onClick={handleImageClick}
                                    >
                                        {uploading ? (
                                            <Spinner animation="border" style={{ color: THEME_COLOR }} />
                                        ) : (
                                            <Image src={profileImage} width="100%" height="100%" className="object-fit-cover" onError={(e) => e.target.src = `https://ui-avatars.com/api/?name=${user.fullName}&background=eee&color=333`} />
                                        )}
                                        {!uploading && (
                                            <div className="position-absolute top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center opacity-0 hover-opacity-100 transition-all">
                                                <FaCamera className="text-white fs-4 mb-1" />
                                            </div>
                                        )}
                                    </div>
                                    <input type="file" ref={fileInputRef} style={{ display: 'none' }} accept="image/*" onChange={handleFileChange} />
                                </div>
                                <h5 className="fw-bolder mb-1 text-dark fs-4">{user.fullName}</h5>
                                <Badge bg={isAdmin ? 'danger' : 'primary'} className="rounded-pill px-3 py-1 fw-bold small bg-opacity-10" style={{ color: isAdmin ? '#dc3545' : '#0d6efd' }}>
                                    {userRole}
                                </Badge>
                            </Card.Body>
                        </Card>

                        <div className="bg-white p-3 rounded-4 shadow-sm">
                            <ListGroup variant="flush" className="border-0 gap-1">
                                <ListGroup.Item action className={`menu-item rounded-3 border-0 transition-all ${activeTab === 'user' ? 'active-gradient shadow-sm' : 'hover-bg-light'}`} onClick={() => handleTabChange('user')}>
                                    <FaUserAlt className="me-3 icon" /> {t('profile.menu_user') || 'User Details'}
                                </ListGroup.Item>
                                <ListGroup.Item action className={`menu-item rounded-3 border-0 transition-all ${activeTab === 'company' ? 'active-gradient shadow-sm' : 'hover-bg-light'}`} onClick={() => handleTabChange('company')}>
                                    <FaBuilding className="me-3 icon" /> {t('profile.menu_company') || 'Company Profile'}
                                </ListGroup.Item>
                                <ListGroup.Item action className={`menu-item rounded-3 border-0 transition-all ${activeTab === 'security' ? 'active-gradient shadow-sm' : 'hover-bg-light'}`} onClick={() => handleTabChange('security')}>
                                    <FaShieldAlt className="me-3 icon" /> {t('profile.menu_security') || 'Security & Login'}
                                </ListGroup.Item>
                                <ListGroup.Item action className={`menu-item rounded-3 border-0 transition-all ${activeTab === 'preferences' ? 'active-gradient shadow-sm' : 'hover-bg-light'}`} onClick={() => handleTabChange('preferences')}>
                                    <FaCog className="me-3 icon" /> {t('profile.menu_preferences') || 'Preferences'}
                                </ListGroup.Item>
                            </ListGroup>
                        </div>
                    </Col>

                    {/* --- CONTENT AREA --- */}
                    <Col lg={8} xl={9}>
                        <div className={animateTab ? 'tab-enter-active' : ''}>
                            
                            {/* 1. USER INFORMATION TAB */}
                            {activeTab === 'user' && (
                                <div>
                                    <div className="d-flex align-items-center justify-content-between mb-4">
                                        <div className="d-flex align-items-center">
                                            <div className="bg-primary bg-opacity-10 p-2 rounded-circle me-3 text-primary"><FaIdBadge size={20}/></div>
                                            <h4 className="fw-bolder text-dark mb-0">{t('profile.personal_details') || 'Personal Details'}</h4>
                                        </div>
                                        <Button 
                                            variant={isEditingUser ? 'outline-secondary' : 'light'} 
                                            className="rounded-pill px-3 fw-bold shadow-sm d-flex align-items-center"
                                            onClick={() => setIsEditingUser(!isEditingUser)}
                                        >
                                            {isEditingUser ? <><FaTimes className="me-2"/> Cancel</> : <><FaEdit className="me-2"/> Edit Profile</>}
                                        </Button>
                                    </div>
                                    
                                    <Card className="border-0 shadow-sm rounded-4 p-2 p-md-3">
                                        <Card.Body>
                                            {isEditingUser ? (
                                                <Form onSubmit={handleUpdateUser}>
                                                    <Row className="g-4">
                                                        <Col md={6} className="modal-input-wrapper">
                                                            <Form.Control type="text" className="modal-input" placeholder=" " value={userDataForm.fullName} onChange={(e) => setUserDataForm({...userDataForm, fullName: e.target.value})} required/>
                                                            <label className="modal-label">Full Name</label>
                                                        </Col>
                                                        <Col md={6} className="modal-input-wrapper">
                                                            <Form.Control type="text" className="modal-input" placeholder=" " value={userDataForm.phoneNumber} onChange={(e) => setUserDataForm({...userDataForm, phoneNumber: e.target.value})} />
                                                            <label className="modal-label">Phone Number</label>
                                                        </Col>
                                                        <Col md={12} className="modal-input-wrapper">
                                                            <Form.Control type="email" className="modal-input bg-light text-muted" placeholder=" " value={user.email} disabled />
                                                            <label className="modal-label">Email Address (Cannot be changed)</label>
                                                        </Col>
                                                    </Row>
                                                    <div className="text-end mt-4">
                                                        <Button type="submit" disabled={loading} className="rounded-pill px-4 py-2 fw-bold custom-bg-theme border-0 shadow-sm">
                                                            {loading ? <Spinner size="sm" animation="border"/> : <><FaSave className="me-2"/> Save Changes</>}
                                                        </Button>
                                                    </div>
                                                </Form>
                                            ) : (
                                                <Row className="g-4">
                                                    <Col md={6}>
                                                        <div className="p-3 bg-light rounded-4 border border-light transition-all hover-border-theme hover-lift-subtle">
                                                            <label className="text-muted small fw-bold text-uppercase mb-1">{t('profile.fullname') || 'Full Name'}</label>
                                                            <p className="mb-0 fw-bold text-dark fs-5">{user.fullName}</p>
                                                        </div>
                                                    </Col>
                                                    <Col md={6}>
                                                        <div className="p-3 bg-light rounded-4 border border-light transition-all hover-border-theme hover-lift-subtle">
                                                            <label className="text-muted small fw-bold text-uppercase mb-1">{t('profile.email') || 'Email Address'}</label>
                                                            <p className="mb-0 fw-bold text-dark fs-5">{user.email}</p>
                                                        </div>
                                                    </Col>
                                                    <Col md={6}>
                                                        <div className="p-3 bg-light rounded-4 border border-light transition-all hover-border-theme hover-lift-subtle">
                                                            <label className="text-muted small fw-bold text-uppercase mb-1">Phone Number</label>
                                                            <p className="mb-0 fw-bold text-dark fs-5">{user.phoneNumber || 'Not provided'}</p>
                                                        </div>
                                                    </Col>
                                                    <Col md={6}>
                                                        <div className="p-3 bg-light rounded-4 border border-light transition-all hover-border-theme hover-lift-subtle">
                                                            <label className="text-muted small fw-bold text-uppercase mb-1">{t('profile.role') || 'Role'}</label>
                                                            <p className="mb-0 fw-bold text-dark fs-5">{userRole}</p>
                                                        </div>
                                                    </Col>
                                                </Row>
                                            )}
                                        </Card.Body>
                                    </Card>
                                </div>
                            )}

                            {/* 2. COMPANY INFORMATION TAB */}
                            {activeTab === 'company' && (
                                <div>
                                    <div className="d-flex align-items-center justify-content-between mb-4">
                                        <div className="d-flex align-items-center">
                                            <div className="bg-success bg-opacity-10 p-2 rounded-circle me-3 text-success"><FaBuilding size={20}/></div>
                                            <h4 className="fw-bolder text-dark mb-0">{t('profile.menu_company') || 'Company Profile'}</h4>
                                        </div>
                                        {isAdmin && (
                                            <Button 
                                                variant={isEditingCompany ? 'outline-secondary' : 'light'} 
                                                className="rounded-pill px-3 fw-bold shadow-sm d-flex align-items-center"
                                                onClick={() => setIsEditingCompany(!isEditingCompany)}
                                            >
                                                {isEditingCompany ? <><FaTimes className="me-2"/> Cancel</> : <><FaEdit className="me-2"/> Edit Company</>}
                                            </Button>
                                        )}
                                    </div>
                                    
                                    {isEditingCompany ? (
                                        <Card className="border-0 shadow-sm rounded-4 p-4 mb-5">
                                            <Form onSubmit={handleUpdateCompany}>
                                                <Row className="g-4">
                                                    <Col md={6} className="modal-input-wrapper">
                                                        <Form.Control type="text" className="modal-input" placeholder=" " value={companyDataForm.companyName} onChange={(e) => setCompanyDataForm({...companyDataForm, companyName: e.target.value})} required/>
                                                        <label className="modal-label">Organization Name</label>
                                                    </Col>
                                                    <Col md={6} className="modal-input-wrapper">
                                                        <Form.Control type="email" className="modal-input" placeholder=" " value={companyDataForm.email} onChange={(e) => setCompanyDataForm({...companyDataForm, email: e.target.value})} />
                                                        <label className="modal-label">Corporate Email</label>
                                                    </Col>
                                                    <Col md={6} className="modal-input-wrapper">
                                                        <Form.Control type="text" className="modal-input" placeholder=" " value={companyDataForm.contactNumber} onChange={(e) => setCompanyDataForm({...companyDataForm, contactNumber: e.target.value})} />
                                                        <label className="modal-label">Contact Number</label>
                                                    </Col>
                                                    <Col md={6} className="modal-input-wrapper">
                                                        <Form.Control type="text" className="modal-input" placeholder=" " value={companyDataForm.address} onChange={(e) => setCompanyDataForm({...companyDataForm, address: e.target.value})} />
                                                        <label className="modal-label">Main Address</label>
                                                    </Col>
                                                </Row>
                                                <div className="text-end mt-4">
                                                    <Button type="submit" disabled={loading} className="rounded-pill px-4 py-2 fw-bold custom-bg-theme border-0 shadow-sm">
                                                        {loading ? <Spinner size="sm" animation="border"/> : <><FaSave className="me-2"/> Save Company Info</>}
                                                    </Button>
                                                </div>
                                            </Form>
                                        </Card>
                                    ) : (
                                        <Row className="g-4 mb-5">
                                            <Col md={6}>
                                                <div className="p-4 rounded-4 bg-white shadow-sm border-0 h-100 hover-lift transition-all position-relative overflow-hidden">
                                                    <div className="position-absolute top-0 end-0 p-3 opacity-10 text-success"><FaBuilding size={60}/></div>
                                                    <label className="text-muted small fw-bold text-uppercase mb-2 d-block position-relative z-1">Organization Name</label>
                                                    <span className="fw-bolder text-dark fs-4 position-relative z-1">{user.company?.companyName || 'Not Set'}</span>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="p-4 rounded-4 bg-white shadow-sm border-0 h-100 hover-lift transition-all">
                                                    <label className="text-muted small fw-bold text-uppercase mb-2 d-block">Corporate Email</label>
                                                    <div className="d-flex align-items-center text-dark fs-5 fw-medium">
                                                        <FaEnvelope className="me-3 text-primary opacity-75"/> {user.company?.email || 'N/A'}
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="p-4 rounded-4 bg-white shadow-sm border-0 h-100 hover-lift transition-all">
                                                    <label className="text-muted small fw-bold text-uppercase mb-2 d-block">Main Address</label>
                                                    <div className="d-flex align-items-start text-dark fw-medium fs-5">
                                                        <FaMap className="me-3 mt-1 text-info opacity-75"/> <span>{user.company?.address || 'No Address Provided'}</span>
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="p-4 rounded-4 bg-white shadow-sm border-0 h-100 hover-lift transition-all">
                                                    <label className="text-muted small fw-bold text-uppercase mb-2 d-block">Contact Number</label>
                                                    <div className="d-flex align-items-center text-dark fw-bold fs-4">
                                                        <FaPhone className="me-3 text-success opacity-75"/> {user.company?.contactNumber || user.company?.phoneNumber || 'N/A'}
                                                    </div>
                                                </div>
                                            </Col>
                                        </Row>
                                    )}

                                    <div className="d-flex align-items-center mb-3">
                                        <FaMapMarkerAlt className="me-2 text-secondary fs-5" />
                                        <h5 className="fw-bolder mb-0 text-secondary text-uppercase small">Assigned Branches</h5>
                                    </div>
                                    <Row className="g-3">
                                        {user.branches?.length > 0 ? (
                                            user.branches.map((branch, idx) => (
                                                <Col md={6} xl={4} key={idx}>
                                                    <div className={`p-3 rounded-4 border d-flex align-items-center justify-content-between transition-all hover-lift ${String(branch.branchId) === currentBranchId ? 'border-success bg-success bg-opacity-10 shadow-sm' : 'bg-white border-light shadow-sm'}`}>
                                                        <div className="d-flex align-items-center">
                                                            <div className={`p-2 rounded-circle me-3 ${String(branch.branchId) === currentBranchId ? 'bg-success text-white shadow-sm' : 'bg-light text-muted'}`}>
                                                                <FaMapMarkerAlt />
                                                            </div>
                                                            <div>
                                                                <div className="fw-bolder text-dark" style={{fontSize: '0.95rem'}}>{branch.branchName}</div>
                                                                <div className="text-muted small">{branch.location}</div>
                                                            </div>
                                                        </div>
                                                        {String(branch.branchId) === currentBranchId && <Badge bg="success" className="rounded-pill px-2">Active</Badge>}
                                                    </div>
                                                </Col>
                                            ))
                                        ) : (
                                            <Col xs={12}>
                                                <div className="text-center p-5 border border-dashed rounded-4 text-muted bg-white">
                                                    <FaInfoCircle className="mb-2 fs-3 d-block mx-auto opacity-50"/>
                                                    No branches currently assigned to this account.
                                                </div>
                                            </Col>
                                        )}
                                    </Row>
                                </div>
                            )}

                            {/* 3. SECURITY TAB */}
                            {activeTab === 'security' && (
                                <div>
                                    <div className="d-flex align-items-center mb-4">
                                        <div className="bg-warning bg-opacity-10 p-2 rounded-circle me-3 text-warning"><FaShieldAlt size={20}/></div>
                                        <h4 className="fw-bolder text-dark mb-0">{t('profile.menu_security') || 'Security Settings'}</h4>
                                    </div>
                                    
                                    <Card className={`border-2 shadow-sm rounded-4 mb-4 position-relative overflow-hidden ${is2FAEnabled ? 'border-success' : 'border-warning'}`}>
                                        <div className={`position-absolute top-0 end-0 p-4 opacity-10 ${is2FAEnabled ? 'text-success' : 'text-warning'}`} style={{ transform: 'translate(20%, -20%)' }}>
                                            {is2FAEnabled ? <FaShieldAlt size={120}/> : <FaExclamationTriangle size={120}/>}
                                        </div>
                                        <Card.Body className="p-4 p-md-5 d-flex align-items-center justify-content-between flex-wrap gap-4 position-relative z-1">
                                            <div className="d-flex align-items-center">
                                                <div className={`p-4 rounded-circle me-4 shadow-sm ${is2FAEnabled ? 'bg-success bg-gradient text-white' : 'bg-warning bg-gradient text-white'}`}>
                                                    {is2FAEnabled ? <FaShieldAlt size={32} /> : <FaExclamationTriangle size={32} />}
                                                </div>
                                                <div>
                                                    <h4 className={`fw-bolder mb-1 ${is2FAEnabled ? 'text-success' : 'text-warning'}`}>
                                                        {is2FAEnabled ? (t('profile.secured') || 'Account is Secured') : (t('profile.unsecured') || '2FA is Disabled')}
                                                    </h4>
                                                    <p className="text-muted mb-0 fw-medium">Two-factor authentication adds an extra layer of security.</p>
                                                </div>
                                            </div>
                                            <div>
                                                {is2FAEnabled ? (
                                                    <Button variant="danger" className="rounded-pill px-4 py-2 fw-bold hover-lift border-0 shadow-sm bg-gradient" onClick={() => setShowDisableModal(true)}>
                                                        <FaLockOpen className="me-2"/> {t('profile.disable_2fa') || 'Disable 2FA'}
                                                    </Button>
                                                ) : (
                                                    <Button variant="success" className="rounded-pill px-4 py-2 fw-bold shadow-sm hover-lift border-0 custom-bg-theme bg-gradient" onClick={handleStartSetup}>
                                                        <FaQrcode className="me-2"/> {t('profile.enable_2fa') || 'Enable 2FA'}
                                                    </Button>
                                                )}
                                            </div>
                                        </Card.Body>
                                    </Card>

                                    <Card className="border-0 shadow-sm rounded-4 hover-border-theme transition-all">
                                        <Card.Body className="p-4 p-md-5 d-flex align-items-center justify-content-between flex-wrap gap-4">
                                            <div className="d-flex align-items-center">
                                                <div className="p-3 rounded-circle me-4 bg-light text-secondary border shadow-sm">
                                                    <FaKey size={28} />
                                                </div>
                                                <div>
                                                    <h5 className="fw-bolder mb-1 text-dark">Password Management</h5>
                                                    <p className="text-muted small mb-0 fw-medium">Update your password regularly to keep your account safe.</p>
                                                </div>
                                            </div>
                                            <Button variant="dark" className="rounded-pill px-4 py-2 fw-bold shadow-sm hover-lift bg-gradient" onClick={() => setShowPassModal(true)}>
                                                {t('profile.change_password') || 'Change Password'}
                                            </Button>
                                        </Card.Body>
                                    </Card>
                                </div>
                            )}

                            {/* 4. PREFERENCES TAB */}
                            {activeTab === 'preferences' && (
                                <div>
                                    <div className="d-flex align-items-center mb-4">
                                        <div className="bg-info bg-opacity-10 p-2 rounded-circle me-3 text-info"><FaCog size={20}/></div>
                                        <h4 className="fw-bolder text-dark mb-0">{t('profile.menu_preferences') || 'System Preferences'}</h4>
                                    </div>
                                    <Card className="border-0 shadow-sm rounded-4 p-2 p-md-4 mb-4">
                                        <Card.Body>
                                            
                                            {/* Language Settings */}
                                            <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between pb-4 mb-4 border-bottom border-light gap-3">
                                                <div className="d-flex align-items-center">
                                                    <div className="p-3 rounded-circle me-4 bg-light text-secondary border shadow-sm">
                                                        <FaGlobeAsia size={24} />
                                                    </div>
                                                    <div>
                                                        <h5 className="fw-bolder mb-1 text-dark">{t('profile.language') || 'Language'}</h5>
                                                        <p className="text-muted small mb-0 fw-medium">Select your preferred system language.</p>
                                                    </div>
                                                </div>
                                                <div className="d-flex gap-2 bg-light p-1 rounded-pill border shadow-sm">
                                                    <Button variant={i18n.language === 'en' ? 'white' : 'transparent'} className={`rounded-pill px-4 py-2 border-0 fw-bold small transition-all ${i18n.language === 'en' ? 'shadow-sm text-success' : 'text-muted'}`} onClick={() => changeLanguage('en')}>
                                                        English
                                                    </Button>
                                                    <Button variant={i18n.language === 'km' ? 'white' : 'transparent'} className={`rounded-pill px-4 py-2 border-0 fw-bold small transition-all ${i18n.language === 'km' ? 'shadow-sm text-success' : 'text-muted'}`} onClick={() => changeLanguage('km')}>
                                                        ខ្មែរ
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* Theme Settings */}
                                            <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between pb-4 mb-4 border-bottom border-light gap-3">
                                                <div className="d-flex align-items-center">
                                                    <div className="p-3 rounded-circle me-4 bg-light text-secondary border shadow-sm">
                                                        {darkMode ? <FaMoon size={24} /> : <FaSun size={24} />}
                                                    </div>
                                                    <div>
                                                        <h5 className="fw-bolder mb-1 text-dark">{t('profile.theme') || 'Theme Appearance'}</h5>
                                                        <p className="text-muted small mb-0 fw-medium">Customize your workspace appearance.</p>
                                                    </div>
                                                </div>
                                                <div className="d-flex gap-2 bg-light p-1 rounded-pill border shadow-sm">
                                                    <Button variant={!darkMode ? 'white' : 'transparent'} className={`rounded-pill px-4 py-2 border-0 fw-bold small transition-all ${!darkMode ? 'shadow-sm text-dark' : 'text-muted'}`} onClick={() => setDarkMode(false)}>
                                                        {t('profile.light_mode') || 'Light'}
                                                    </Button>
                                                    <Button variant={darkMode ? 'dark' : 'transparent'} className={`rounded-pill px-4 py-2 border-0 fw-bold small transition-all ${darkMode ? 'shadow-sm text-white' : 'text-muted'}`} onClick={() => setDarkMode(true)}>
                                                        {t('profile.dark_mode') || 'Dark'}
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* Notification Preferences */}
                                            <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
                                                <div className="d-flex align-items-center">
                                                    <div className="p-3 rounded-circle me-4 bg-light text-secondary border shadow-sm">
                                                        <FaBell size={24} />
                                                    </div>
                                                    <div>
                                                        <h5 className="fw-bolder mb-1 text-dark">Email Notifications</h5>
                                                        <p className="text-muted small mb-0 fw-medium">Receive updates about inventory changes.</p>
                                                    </div>
                                                </div>
                                                <Form.Check 
                                                    type="switch"
                                                    id="custom-switch"
                                                    className="fs-3 custom-switch-theme"
                                                    checked={emailNotifications}
                                                    onChange={(e) => setEmailNotifications(e.target.checked)}
                                                />
                                            </div>

                                        </Card.Body>
                                    </Card>
                                </div>
                            )}
                        </div>
                    </Col>
                </Row>
            </Container>

            {/* ==========================================
                MODALS
            ========================================== */}
            
            {/* Image Crop Modal */}
            <Modal show={showCropModal} onHide={() => setShowCropModal(false)} backdrop="static" centered size="lg" contentClassName="rounded-4 border-0 shadow-lg bg-dark text-white">
                <Modal.Header closeButton closeVariant="white" className="border-secondary">
                    <Modal.Title className="fw-bolder">Adjust Profile Picture</Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-0 position-relative" style={{ height: '400px' }}>
                    {imageSrc && (
                        <Cropper
                            image={imageSrc}
                            crop={crop}
                            zoom={zoom}
                            aspect={1}
                            cropShape="round"
                            showGrid={false}
                            onCropChange={setCrop}
                            onCropComplete={onCropComplete}
                            onZoomChange={setZoom}
                        />
                    )}
                </Modal.Body>
                <Modal.Footer className="border-secondary d-flex justify-content-between align-items-center">
                    <div className="w-50 d-flex align-items-center gap-3">
                        <span className="small text-light">Zoom</span>
                        <Form.Range value={zoom} min={1} max={3} step={0.1} onChange={(e) => setZoom(e.target.value)} />
                    </div>
                    <div className="d-flex gap-2">
                        <Button variant="outline-light" className="rounded-pill px-4" onClick={() => setShowCropModal(false)}>Cancel</Button>
                        <Button variant="success" className="rounded-pill px-4 shadow-sm custom-bg-theme border-0" onClick={handleCropSave} disabled={uploading}>
                            {uploading ? <Spinner size="sm" animation="border" /> : 'Save Picture'}
                        </Button>
                    </div>
                </Modal.Footer>
            </Modal>

            <Modal show={showSetupModal} onHide={() => setShowSetupModal(false)} centered backdrop="static" size="sm" contentClassName="rounded-4 border-0 shadow-lg">
                <Modal.Body className="p-0 rounded-4 overflow-hidden">
                    <div className="bg-success p-4 text-center text-white bg-gradient position-relative overflow-hidden">
                        <FaShieldAlt size={80} className="position-absolute opacity-25" style={{ top: '-10px', right: '-10px' }}/>
                        <FaQrcode size={40} className="mb-2 position-relative z-1"/>
                        <h5 className="fw-bolder m-0 position-relative z-1">Secure Account</h5>
                    </div>
                    <div className="p-4">
                        <div className="text-center mb-4">
                            {qrData.url ? (
                                <div className="d-inline-block p-2 bg-white rounded-4 shadow-sm mb-3 border">
                                    <Image src={qrData.url} width="160" className="rounded-3" />
                                </div>
                            ) : <Spinner animation="grow" style={{ color: THEME_COLOR }} />}
                            <div className="small text-muted mt-2">Secret Key: <br/><code className="text-dark fw-bolder bg-light px-3 py-2 rounded-3 mt-1 d-inline-block border">{qrData.secret}</code></div>
                        </div>
                        
                        <div className="modal-input-wrapper mb-4">
                            <Form.Control type="text" className="modal-input text-center fs-5 fw-bold" placeholder=" " value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g,''))} maxLength={6} style={{ letterSpacing: '6px' }} />
                            <label className="modal-label" style={{ left: '50%', transform: 'translate(-50%, -50%)' }}>6-Digit Code</label>
                        </div>

                        <Button variant="success" className="w-100 fw-bold py-3 rounded-pill custom-bg-theme border-0 shadow-sm hover-lift" onClick={handleActivateAndStore} disabled={otp.length < 6}>Verify & Activate</Button>
                        <div className="text-center mt-3">
                            <Button variant="link" className="text-muted text-decoration-none small fw-bold" onClick={() => {setShowSetupModal(false); setOtp('');}}>Cancel</Button>
                        </div>
                    </div>
                </Modal.Body>
            </Modal>

            <Modal show={showDisableModal} onHide={() => setShowDisableModal(false)} centered size="sm" contentClassName="rounded-4 border-0 shadow-lg">
                <Modal.Body className="p-4 text-center">
                    <div className="text-danger mb-3 p-3 bg-danger bg-opacity-10 d-inline-block rounded-circle"><FaExclamationTriangle size={32} /></div>
                    <h5 className="fw-bolder mb-2 text-dark">Disable 2FA?</h5>
                    <p className="text-muted small mb-4">This will lower your account security. Enter your current code to confirm.</p>
                    
                    <div className="modal-input-wrapper mb-4">
                        <Form.Control type="text" className="modal-input text-center fs-5 fw-bold" placeholder=" " onChange={(e) => setOtp(e.target.value.replace(/\D/g,''))} maxLength={6} style={{ letterSpacing: '6px' }} />
                        <label className="modal-label" style={{ left: '50%', transform: 'translate(-50%, -50%)' }}>Current Code</label>
                    </div>

                    <Button variant="danger" className="w-100 fw-bold py-3 rounded-pill border-0 shadow-sm hover-lift bg-gradient" onClick={handleConfirmDisable} disabled={otp.length < 6}>Disable 2FA</Button>
                    <div className="text-center mt-3">
                        <Button variant="link" className="text-muted text-decoration-none small fw-bold" onClick={() => {setShowDisableModal(false); setOtp('');}}>Cancel</Button>
                    </div>
                </Modal.Body>
            </Modal>

            <Modal show={showPassModal} onHide={() => setShowPassModal(false)} centered contentClassName="rounded-4 border-0 shadow-lg">
                <Modal.Header closeButton className="border-0 px-4 pt-4 pb-0">
                    <Modal.Title className="fw-bolder text-dark fs-4">Change Password</Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-4">
                    <Form onSubmit={handleUpdatePassword}>
                        <div className="mb-4">
                            <div className="modal-input-wrapper mb-3">
                                <Form.Control type="password" className="modal-input" placeholder=" " required onChange={(e) => setPassData({...passData, newPassword: e.target.value})} />
                                <label className="modal-label">New Password</label>
                            </div>
                            <div className="modal-input-wrapper">
                                <Form.Control type="password" className="modal-input" placeholder=" " required onChange={(e) => setPassData({...passData, confirmPassword: e.target.value})} />
                                <label className="modal-label">Confirm Password</label>
                            </div>
                        </div>

                        <div className={`p-4 rounded-4 mb-4 border ${is2FAEnabled ? 'bg-success bg-opacity-10 border-success border-opacity-50' : 'bg-light border-light'}`}>
                            <div className="d-flex align-items-center mb-3">
                                <FaShieldAlt className={`me-3 fs-5 ${is2FAEnabled ? 'text-success' : 'text-muted'}`} />
                                <span className={`fw-bolder ${is2FAEnabled ? 'text-success' : 'text-dark'}`}>
                                    {is2FAEnabled ? 'Security Verification Required' : 'Standard Verification'}
                                </span>
                            </div>
                            <div className="modal-input-wrapper mb-0">
                                <Form.Control 
                                    type="text" 
                                    className="modal-input text-center fs-5 fw-bold bg-white" 
                                    placeholder=" " 
                                    required={is2FAEnabled}
                                    disabled={!is2FAEnabled} 
                                    onChange={(e) => setPassData({...passData, code: e.target.value})} 
                                    maxLength={6}
                                    style={{ letterSpacing: is2FAEnabled ? '4px' : 'normal' }}
                                />
                                <label className="modal-label" style={{ left: '50%', transform: 'translate(-50%, -50%)' }}>
                                    {is2FAEnabled ? "6-Digit 2FA Code" : "2FA Disabled"}
                                </label>
                            </div>
                        </div>

                        <Button type="submit" className="w-100 py-3 fw-bold rounded-pill shadow-sm border-0 custom-bg-theme hover-lift bg-gradient">
                            Update Password
                        </Button>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* Custom Styles */}
            <style>{`
                .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                .font-sans { font-family: 'Inter', sans-serif; }
                .max-w-7xl { max-width: 1400px; margin: 0 auto; }
                .custom-bg-theme { background-color: ${THEME_COLOR} !important; color: white; }
                .custom-bg-theme:hover:not(:disabled) { background-color: #55b355 !important; }
                
                /* Switch Checkbox Theme */
                .custom-switch-theme .form-check-input:checked { background-color: ${THEME_COLOR}; border-color: ${THEME_COLOR}; }
                
                /* Sidebar Menu */
                .menu-item { color: #64748b; font-weight: 600; padding: 14px 20px; cursor: pointer; }
                .menu-item .icon { color: #94a3b8; transition: color 0.3s ease; }
                .hover-bg-light:hover { background-color: #f8fafc; color: #0f172a; }
                .hover-bg-light:hover .icon { color: ${THEME_COLOR}; }
                
                .active-gradient { 
                    background: linear-gradient(135deg, ${THEME_COLOR} 0%, #46a346 100%); 
                    color: white !important; 
                }
                .active-gradient .icon { color: white !important; }

                /* CSS-Only Floating Labels */
                .modal-input-wrapper { position: relative; width: 100%; }
                .modal-input { 
                    height: 56px; padding: 22px 16px 6px; border-radius: 12px; 
                    background: #f8fafc; border: 2px solid transparent; width: 100%; 
                    transition: all 0.2s ease; font-size: 1rem; color: #1f2937; box-shadow: none !important;
                }
                .modal-input:focus { background: #fff; border-color: ${THEME_COLOR}; outline: none; box-shadow: 0 4px 15px rgba(102,204,102,0.15) !important; }
                .modal-input:disabled { background-color: #e9ecef; color: #6c757d; }
                .modal-label { 
                    position: absolute; left: 16px; top: 50%; transform: translateY(-50%); 
                    color: #94a3b8; pointer-events: none; transition: all 0.2s ease; margin: 0; font-weight: 500;
                }
                .modal-input:focus ~ .modal-label, .modal-input:not(:placeholder-shown) ~ .modal-label { 
                    top: 14px; font-size: 0.75rem; font-weight: 700; color: ${THEME_COLOR}; 
                }

                /* Hover Effects */
                .hover-opacity-100:hover { opacity: 1 !important; }
                .hover-scale:hover { transform: scale(1.05); }
                .hover-border-theme:hover { border-color: ${THEME_COLOR} !important; }
                .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s; }
                .hover-lift:hover { transform: translateY(-4px); box-shadow: 0 15px 30px rgba(0,0,0,0.08) !important; }
                .hover-lift-subtle { transition: transform 0.2s ease; }
                .hover-lift-subtle:hover { transform: translateY(-2px); box-shadow: 0 8px 15px rgba(0,0,0,0.05) !important; }

                /* Animations */
                @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes slideRight { from { opacity: 0; transform: translateX(-15px); } to { opacity: 1; transform: translateX(0); } }
                @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
                
                .fade-in-up { opacity: 0; animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .tab-enter-active { animation: slideRight 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .shake-anim { animation: shake 0.4s ease-in-out; }
            `}</style>
        </div>
    );
};

export default UserProfile;