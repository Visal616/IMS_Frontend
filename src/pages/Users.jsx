import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { userService } from '../api/userService';
import { roleService } from '../api/roleService';
import { companyService } from '../api/companyService';
import { branchService } from '../api/branchService';
import { Container, Table, Button, Card, Row, Col, Form, InputGroup, Spinner, Modal, Badge, Image, Alert } from 'react-bootstrap';
import { FaArrowLeft, FaPlus, FaTrash, FaEdit, FaSearch, FaUsers, FaEnvelope, FaPhone, FaBuilding, FaCamera, FaMapMarkerAlt, FaUserShield } from 'react-icons/fa';
import Cropper from 'react-easy-crop';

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

const Users = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    
    const context = useOutletContext();
    const THEME_COLOR = context?.THEME_COLOR || '#66cc66';
    const adminCompanyId = localStorage.getItem('selectedCompanyId'); 

    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [branches, setBranches] = useState([]); 
    const [loading, setLoading] = useState(true);

    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 6;

    const [showModal, setShowModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [previewUrl, setPreviewUrl] = useState(null);
    
    const [formData, setFormData] = useState({
        email: '', fullName: '', password: '', phoneNumber: '',
        companyId: adminCompanyId || '', roleId: '', status: true,
        profileImageUrl: '', imageFile: null
    });

    const [selectedBranchIds, setSelectedBranchIds] = useState([]);

    // --- Image Cropper States ---
    const [showCropModal, setShowCropModal] = useState(false);
    const [imageSrc, setImageSrc] = useState(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const userFetchPromise = adminCompanyId 
                ? userService.getByCompany(adminCompanyId) 
                : userService.getAll();

            const [userData, roleData, companyData, branchData] = await Promise.all([
                userFetchPromise,
                roleService.getAll(),
                companyService.getAll(),
                branchService.getAll()
            ]);
            
            setUsers(userData || []);
            setRoles(roleData || []);
            setCompanies(companyData || []);
            setBranches(branchData || []);
        } catch (err) { 
            setError(t('common.error_load') || 'Error loading data');
        } finally { 
            setLoading(false); 
        }
    };

    // --- Cropper Handlers ---
    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.addEventListener('load', () => {
                setImageSrc(reader.result);
                setShowCropModal(true);
            });
            reader.readAsDataURL(file);
            e.target.value = null; 
        }
    };

    const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const handleCropSave = async () => {
        try {
            const croppedFile = await getCroppedImg(imageSrc, croppedAreaPixels);
            setFormData({ ...formData, imageFile: croppedFile });
            setPreviewUrl(URL.createObjectURL(croppedFile));
            setShowCropModal(false);
        } catch (e) {
            console.error(e);
            setError("Failed to crop image.");
        }
    };

    // --- Form Handlers ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');

        try {
            let finalImagePath = formData.profileImageUrl;
            
            // 1. Upload the image if a new file was selected
            if (formData.imageFile) {
                const uploadResponse = await userService.uploadImage(formData.imageFile);
                finalImagePath = uploadResponse.imageUrl; 
            }

            // 2. Build the STRICT payload for Spring Boot
            const payload = {
                email: formData.email,
                fullName: formData.fullName,
                phoneNumber: formData.phoneNumber,
                profileImageUrl: finalImagePath,
                
                // MAPPING: React 'password' -> Java 'passwordHash'
                passwordHash: formData.password || null, 
                
                // STRICT BOOLEANS (Prevents Jackson parsing errors)
                status: formData.status === true || formData.status === 'true',
                twoFactorEnabled: false, 
                
                // OBJECT WRAPPERS (For Java Relationships)
                role: formData.roleId ? { roleId: String(formData.roleId) } : null,
                company: formData.companyId ? { companyId: String(formData.companyId) } : null,
                branches: selectedBranchIds.map(id => ({ branchId: String(id) }))
            };

            // 🔍 DEBUG: Check your browser console to verify this prints correctly!
            console.log("SENDING PAYLOAD TO BACKEND:", payload);

            if (editId) {
                await userService.update(editId, payload);
            } else {
                await userService.create(payload);
            }

            setShowModal(false);
            loadData(); // Refresh the table
            
        } catch (err) {
            console.error("API Error Response:", err);
            setError('Failed to save user. Check the browser console and backend terminal.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleBranchToggle = (branchId) => {
        setSelectedBranchIds(prev => 
            prev.includes(branchId) 
                ? prev.filter(id => id !== branchId)
                : [...prev, branchId]
        );
    };

    const handleDelete = async (id) => {
        if (window.confirm(t('users.confirm_delete') || "Are you sure you want to delete this user?")) {
            try {
                await userService.delete(id);
                loadData(); 
            } catch (err) {
                console.error("Failed to delete user", err);
                alert(t('users.err_delete') || "Failed to delete user.");
            }
        }
    };

    const openCreateModal = () => {
        setEditId(null); 
        setFormData({
            email:'', fullName:'', password:'', phoneNumber:'', 
            companyId: adminCompanyId || '', roleId:'', status: true, 
            profileImageUrl:'', imageFile: null
        }); 
        setSelectedBranchIds([]); 
        setPreviewUrl(null);
        setShowModal(true); 
    };

    const handleEdit = (user) => {
        setEditId(user.userId);
        setFormData({
            ...user,
            companyId: user.company?.companyId || adminCompanyId || '',
            roleId: user.role?.roleId || '',
            password: '',
            imageFile: null
        });
        setSelectedBranchIds(user.branches?.map(b => b.branchId) || []);
        
        const existingImage = user.profileImageUrl 
            ? `${IMAGE_BASE_URL}${user.profileImageUrl}` 
            : null;
        setPreviewUrl(existingImage);
        
        setShowModal(true);
    };

    const filteredUsers = users.filter(u => 
        (u.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.email || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentUsers = filteredUsers.slice(indexOfFirstItem, indexOfLastItem);

    if (loading) return <div className="text-center mt-5"><Spinner animation="border" style={{color: THEME_COLOR}}/></div>;

    return (
        <Container fluid className="px-0 theme-transition min-vh-100">
            
            {/* --- Header --- */}
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                <div>
                    <Button variant="link" className="text-decoration-none text-body-secondary p-0 mb-1 hover-text-theme transition-all" onClick={() => navigate('/dashboard')}>
                        <FaArrowLeft className="me-2"/> {t('common.back_to_dashboard') || 'Back'}
                    </Button>
                    <h2 className="fw-bolder text-body mb-0 kh-moul fs-3 d-flex align-items-center gap-3">
                        <div className="bg-body-tertiary p-2 rounded-3 border border-secondary-subtle d-none d-md-block">
                            <FaUsers className="text-body-secondary fs-4" />
                        </div>
                        {t('users.title') || 'Users'}
                    </h2>
                </div>
                <Button 
                    style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} 
                    className="px-4 py-2 fw-bold shadow-sm rounded-pill text-white d-none d-md-flex align-items-center hover-lift custom-bg-theme" 
                    onClick={openCreateModal}
                >
                    <FaPlus className="me-2"/> {t('users.create_title') || 'Create User'}
                </Button>
            </div>

            {/* --- Filter Bar --- */}
            <Card className="bg-body border-0 shadow-sm rounded-4 mb-4 p-2 p-md-3 theme-transition">
                <Row className="g-3 align-items-center m-0">
                    <Col xs={12} md={6} className="px-2">
                        <InputGroup className="hover-border-theme transition-all rounded-pill overflow-hidden border border-secondary-subtle">
                            <InputGroup.Text className="bg-body-tertiary border-0 ps-4 pe-2"><FaSearch className="text-body-secondary"/></InputGroup.Text>
                            <Form.Control 
                                className="border-0 bg-body-tertiary text-body shadow-none py-2" 
                                placeholder={t('users.search_placeholder') || 'Search users...'}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </InputGroup>
                    </Col>
                    <Col xs={12} md={6} className="text-end px-2">
                         <Badge bg="secondary" className="px-3 py-2 rounded-pill fw-medium fs-6 bg-opacity-10 text-body border border-secondary-subtle">
                            {t('common.total') || 'Total'}: <span className="fw-bolder" style={{color: THEME_COLOR}}>{filteredUsers.length}</span>
                         </Badge>
                    </Col>
                </Row>
            </Card>

            {/* --- Desktop Table --- */}
            <div className="d-none d-md-block">
                <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden mb-4">
                    <Table hover responsive className="align-middle mb-0 custom-table">
                        <thead className="bg-body-tertiary text-body-secondary text-uppercase x-small border-bottom border-secondary-subtle">
                            <tr>
                                <th className="ps-4 py-3 border-0 fw-bold">{t('users.th_user') || 'User'}</th>
                                <th className="border-0 fw-bold">{t('users.th_contact') || 'Contact'}</th>
                                <th className="border-0 fw-bold">{t('users.th_role') || 'Role'}</th>
                                <th className="border-0 fw-bold">{t('users.th_status') || 'Status'}</th>
                                <th className="text-center border-0 fw-bold pe-4">{t('common.th_actions') || 'Actions'}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentUsers.map(user => (
                                <tr key={user.userId} className="hover-lift-subtle transition-all">
                                    <td className="ps-4 py-3">
                                        <div className="d-flex align-items-center">
                                            <Image 
                                                src={user.profileImageUrl ? `${IMAGE_BASE_URL}${user.profileImageUrl}` : `https://ui-avatars.com/api/?name=${user.fullName}&background=eee&color=333`} 
                                                roundedCircle width="45" height="45" className="me-3 border shadow-sm object-fit-cover" 
                                            />
                                            <div>
                                                <div className="fw-bold text-body fs-6">{user.fullName}</div>
                                                <div className="text-muted small"><FaBuilding className="me-1"/>{user.company?.companyName || 'N/A'}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <div className="small"><FaEnvelope className="me-2 text-muted"/>{user.email}</div>
                                        <div className="small mt-1"><FaPhone className="me-2 text-muted"/>{user.phoneNumber || '-'}</div>
                                    </td>
                                    <td>
                                        <Badge bg="info" className="bg-opacity-10 text-info border border-info-subtle px-2 py-1">
                                            <FaUserShield className="me-1"/> {user.role?.roleName}
                                        </Badge>
                                    </td>
                                    <td>
                                        <Badge pill bg={user.status ? 'success' : 'secondary'} className="bg-opacity-10 text-success border border-success-subtle px-3 py-2">
                                            {user.status ? 'Active' : 'Inactive'}
                                        </Badge>
                                    </td>
                                    <td className="text-center pe-4">
                                        <div className="d-flex justify-content-end gap-2">
                                            <Button variant="outline-secondary" size="sm" className="rounded-circle bg-body" onClick={() => handleEdit(user)}>
                                                <FaEdit style={{color: THEME_COLOR}}/>
                                            </Button>
                                            <Button variant="outline-danger" size="sm" className="rounded-circle bg-body" onClick={() => handleDelete(user.userId)}>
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
            <div className="d-md-none mb-5 px-2">
                <Row className="g-3">
                    {currentUsers.map(user => (
                        <Col xs={12} key={user.userId}>
                            <Card className="bg-body border-0 shadow-sm rounded-4 overflow-hidden p-3 position-relative">
                                <div className="position-absolute top-0 start-0 h-100" style={{ width: '4px', backgroundColor: THEME_COLOR }}></div>
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <div className="d-flex align-items-center">
                                        <Image 
                                            src={user.profileImageUrl ? `${IMAGE_BASE_URL}${user.profileImageUrl}` : `https://ui-avatars.com/api/?name=${user.fullName}&background=eee&color=333`} 
                                            roundedCircle width="40" height="40" className="me-2 border shadow-sm object-fit-cover" 
                                        />
                                        <div className="fw-bolder fs-6">{user.fullName}</div>
                                    </div>
                                    <div className="d-flex gap-3">
                                        <FaEdit className="text-secondary" onClick={() => handleEdit(user)}/>
                                        <FaTrash className="text-danger" onClick={() => handleDelete(user.userId)}/>
                                    </div>
                                </div>
                                <div className="small text-body-secondary mb-1"><FaEnvelope className="me-2"/>{user.email}</div>
                                <div className="small text-body-secondary"><FaUserShield className="me-2"/>{user.role?.roleName}</div>
                            </Card>
                        </Col>
                    ))}
                </Row>
            </div>

            {/* --- FAB --- */}
            <Button 
                className="position-fixed shadow-lg d-flex d-md-none align-items-center justify-content-center border-0"
                style={{ bottom: '30px', right: '30px', width: '60px', height: '60px', borderRadius: '50%', backgroundColor: THEME_COLOR, zIndex: 1040 }}
                onClick={openCreateModal}
            >
                <FaPlus size={24} className="text-white" />
            </Button>

            {/* --- User Form Modal --- */}
            <Modal show={showModal} onHide={() => setShowModal(false)} centered backdrop="static" size="lg" contentClassName="bg-body rounded-4 border-0 shadow-lg">
                <Modal.Header closeButton className="border-secondary-subtle px-4">
                    <Modal.Title className="fw-bolder kh-moul">{editId ? (t('users.edit_title') || 'Edit User') : (t('users.create_title') || 'Create User')}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body className="p-4">
                        {error && <Alert variant="danger" className="py-2 text-center small rounded-pill">{error}</Alert>}
                        
                        <Row className="g-4">
                            <Col xs={12} className="text-center mb-2">
                                <div className="position-relative d-inline-block">
                                    <Image src={previewUrl || 'https://placehold.co/150'} roundedCircle width="110" height="110" className="border shadow-sm mb-2 object-fit-cover" />
                                    <Form.Label htmlFor="imageUpload" className="position-absolute bottom-0 end-0 bg-white border rounded-circle p-2 shadow-sm" style={{ cursor: 'pointer' }}>
                                        <FaCamera style={{color: THEME_COLOR}} />
                                    </Form.Label>
                                    <Form.Control type="file" id="imageUpload" className="d-none" accept="image/*" onChange={handleImageChange} />
                                </div>
                            </Col>

                            <Col md={6} className="custom-input-wrapper">
                                <Form.Control className="custom-form-control" required value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} placeholder=" " />
                                <label className="custom-floating-label">{t('users.label_name') || 'Full Name'}*</label>
                            </Col>
                            <Col md={6} className="custom-input-wrapper">
                                <Form.Control type="email" className="custom-form-control" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder=" " disabled={editId} />
                                <label className="custom-floating-label">{t('users.label_email') || 'Email'}*</label>
                            </Col>
                            <Col md={6} className="custom-input-wrapper">
                                <Form.Control className="custom-form-control" value={formData.phoneNumber} onChange={e => setFormData({...formData, phoneNumber: e.target.value})} placeholder=" " />
                                <label className="custom-floating-label">{t('users.label_phone') || 'Phone Number'}</label>
                            </Col>
                            <Col md={6} className="custom-input-wrapper">
                                <Form.Select className="custom-form-control pt-4" required value={formData.roleId} onChange={e => setFormData({...formData, roleId: e.target.value})}>
                                    <option value="">Select Role...</option>
                                    {roles.map(r => <option key={r.roleId} value={r.roleId}>{r.roleName}</option>)}
                                </Form.Select>
                                <label className="custom-floating-label" style={{top: '12px', fontSize: '0.7rem', fontWeight: 'bold', color: THEME_COLOR}}>{t('users.label_role') || 'Role'}</label>
                            </Col>
                            
                            <Col md={6} className="custom-input-wrapper">
                                <Form.Select className="custom-form-control pt-4" value={formData.companyId} disabled={!!adminCompanyId} onChange={e => setFormData({...formData, companyId: e.target.value})}>
                                    <option value="">Select Company...</option>
                                    {companies.map(c => <option key={c.companyId} value={c.companyId}>{c.companyName}</option>)}
                                </Form.Select>
                                <label className="custom-floating-label" style={{top: '12px', fontSize: '0.7rem', fontWeight: 'bold', color: THEME_COLOR}}>{t('users.label_company') || 'Company'}</label>
                            </Col>

                            <Col md={6} className="custom-input-wrapper">
                                <Form.Select className="custom-form-control pt-4" value={formData.status.toString()} onChange={e => setFormData({...formData, status: e.target.value === 'true'})}>
                                    <option value="true">Active</option>
                                    <option value="false">Inactive</option>
                                </Form.Select>
                                <label className="custom-floating-label" style={{top: '12px', fontSize: '0.7rem', fontWeight: 'bold', color: THEME_COLOR}}>{t('users.label_status') || 'Status'}</label>
                            </Col>

                            <Col xs={12} className="custom-input-wrapper">
                                <Form.Control type="password" className="custom-form-control" required={!editId} value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} placeholder=" " />
                                <label className="custom-floating-label">{t('users.label_password') || 'Password'} {editId && '(Leave blank to keep)'}</label>
                            </Col>

                            {formData.companyId && (
                                <Col xs={12}>
                                    <Form.Label className="small fw-bold mb-2"><FaMapMarkerAlt className="me-1 text-primary"/> Assign Branches</Form.Label>
                                    <div className="border rounded-3 p-3 bg-body-tertiary overflow-auto" style={{maxHeight: '120px'}}>
                                        <Row className="g-2">
                                            {branches.filter(b => b.company?.companyId == formData.companyId).map(branch => (
                                                <Col xs={6} md={4} key={branch.branchId}>
                                                    <Form.Check type="checkbox" id={`br-${branch.branchId}`} label={branch.branchName} checked={selectedBranchIds.includes(branch.branchId)} onChange={() => handleBranchToggle(branch.branchId)} className="small"/>
                                                </Col>
                                            ))}
                                        </Row>
                                    </div>
                                </Col>
                            )}
                        </Row>
                    </Modal.Body>
                    <Modal.Footer className="border-0 px-4 pb-4">
                        <Button variant="outline-secondary" className="rounded-pill px-4" onClick={() => setShowModal(false)} disabled={submitting}>{t('common.btn_cancel') || 'Cancel'}</Button>
                        <Button type="submit" style={{backgroundColor: THEME_COLOR, borderColor: THEME_COLOR}} className="rounded-pill px-5 text-white fw-bold shadow-sm" disabled={submitting}>
                            {submitting ? <Spinner size="sm" animation="border" /> : (t('common.btn_save') || 'Save')}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* --- Image Crop Modal --- */}
            <Modal show={showCropModal} onHide={() => setShowCropModal(false)} backdrop="static" centered size="lg" contentClassName="rounded-4 border-0 shadow-lg bg-dark text-white" style={{ zIndex: 1060 }}>
                <Modal.Header closeButton closeVariant="white" className="border-secondary">
                    <Modal.Title className="fw-bolder">Crop Profile Picture</Modal.Title>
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
                        <Button variant="success" className="rounded-pill px-4 shadow-sm custom-bg-theme border-0" onClick={handleCropSave}>
                            Confirm Crop
                        </Button>
                    </div>
                </Modal.Footer>
            </Modal>

            <style>{`
                .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                .hover-lift:hover { transform: translateY(-2px); transition: 0.2s; }
                .hover-lift-subtle:hover { background-color: var(--bs-tertiary-bg); transition: 0.2s; }
                .custom-input-wrapper { position: relative; }
                .custom-form-control { height: 58px; padding: 24px 16px 8px; border-radius: 12px; background-color: var(--bs-tertiary-bg) !important; border: 1px solid var(--bs-border-color-translucent) !important; }
                .custom-floating-label { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--bs-secondary-color); pointer-events: none; transition: all 0.2s ease; margin: 0; }
                .custom-form-control:focus ~ .custom-floating-label, .custom-form-control:not(:placeholder-shown) ~ .custom-floating-label { top: 12px; font-size: 0.75rem; font-weight: 700; color: ${THEME_COLOR}; }
            `}</style>
        </Container>
    );
};

export default Users;