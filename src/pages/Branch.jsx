import { useState, useEffect } from 'react';
import { branchService } from '../api/branchService';
import { companyService } from '../api/companyService';
import { Table, Button, Modal, Form, Spinner, Alert, Badge } from 'react-bootstrap';
import { FaMapMarkerAlt, FaEdit, FaTrash, FaPlus, FaBuilding, FaPhone } from 'react-icons/fa';

const Branch = () => {
    const [branches, setBranches] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const [showModal, setShowModal] = useState(false);
    const [editId, setEditId] = useState(null);
    
    const [formData, setFormData] = useState({
        branchName: '',
        location: '',
        contactNumber: '',
        companyId: ''
    });

    // ✅ Get the current context from localStorage
    // Assuming your Auth flow stores 'selectedCompanyId'
    const storedCompanyId = localStorage.getItem('selectedCompanyId');

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            const [branchData, companyData] = await Promise.all([
                branchService.getAll(),
                companyService.getAll()
            ]);
            setBranches(branchData);
            setCompanies(companyData);
        } catch (err) {
            console.error(err);
            setError("Failed to load data.");
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (branch) => {
        setEditId(branch.branchId);
        setFormData({
            branchName: branch.branchName,
            location: branch.location,
            contactNumber: branch.contactNumber,
            companyId: branch.company?.companyId || ''
        });
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            if (editId) {
                await branchService.update(editId, formData);
            } else {
                await branchService.create(formData);
            }
            setShowModal(false);
            loadData();
        } catch (err) {
            alert("Failed to save branch.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this branch?")) {
            try {
                await branchService.delete(id);
                loadData();
            } catch (err) {
                alert("Failed to delete.");
            }
        }
    };

    // ✅ Modified to use localStorage value by default
    const openCreateModal = () => {
        setEditId(null);
        setFormData({ 
            branchName: '', 
            location: '', 
            contactNumber: '', 
            companyId: storedCompanyId || '' // Auto-select stored company
        });
        setShowModal(true);
    };

    if (loading) return <div className="text-center mt-5"><Spinner animation="border" variant="success" /></div>;

    return (
        <div className="p-3">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold mb-0"><FaMapMarkerAlt className="me-2 text-primary"/> គ្រប់គ្រងសាខា <span className="text-muted fs-5 fw-normal">/ Branch Management</span></h2>
                    {storedCompanyId && (
                        <p className="text-muted small mb-0">
                            <FaBuilding className="me-1"/> 
                            Managing branches for: <strong>{companies.find(c => c.companyId === storedCompanyId)?.companyName}</strong>
                        </p>
                    )}
                </div>
                <Button variant="success" onClick={openCreateModal} className="fw-bold shadow-sm rounded-pill px-4">
                    <FaPlus className="me-2"/> បន្ថែមសាខា
                </Button>
            </div>

            {error && <Alert variant="danger" className="rounded-3 border-0 shadow-sm">{error}</Alert>}

            <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
                <Table hover responsive className="align-middle mb-0">
                    <thead className="bg-light text-secondary text-uppercase x-small" style={{ letterSpacing: '0.5px' }}>
                        <tr>
                            <th className="ps-4 py-3">Branch Name</th>
                            <th>Location</th>
                            <th>Contact</th>
                            <th>Company</th>
                            <th className="text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {branches.map(b => (
                            <tr key={b.branchId}>
                                <td className="ps-4 fw-bold text-dark">{b.branchName}</td>
                                <td className="text-muted small">{b.location}</td>
                                <td><FaPhone className="me-2 text-muted small"/>{b.contactNumber || 'N/A'}</td>
                                <td>
                                    <Badge bg="light" className="text-primary border border-primary border-opacity-25 px-3 py-2 fw-normal">
                                        <FaBuilding className="me-1"/> {b.company?.companyName || 'Unassigned'}
                                    </Badge>
                                </td>
                                <td className="text-center">
                                    <Button variant="link" className="text-primary me-2 p-0" onClick={() => handleEdit(b)}><FaEdit size={18}/></Button>
                                    <Button variant="link" className="text-danger p-0" onClick={() => handleDelete(b.branchId)}><FaTrash size={16}/></Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            </div>

            {/* Modal */}
            <Modal show={showModal} onHide={() => setShowModal(false)} centered backdrop="static">
                <Modal.Header closeButton className="border-0 px-4 pt-4">
                    <Modal.Title className="fw-bold">{editId ? 'កែប្រែសាខា' : 'បន្ថែមសាខាថ្មី'}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body className="px-4">
                        <Form.Group className="mb-3">
                            <Form.Label className="small fw-bold text-muted text-uppercase">Branch Name</Form.Label>
                            <Form.Control 
                                required 
                                className="bg-light border-0 py-2 shadow-none"
                                value={formData.branchName} 
                                onChange={e => setFormData({...formData, branchName: e.target.value})} 
                            />
                        </Form.Group>

                        {/* Company Select - Disabled if we have a stored ID to prevent mistakes */}
                        <Form.Group className="mb-3">
                            <Form.Label className="small fw-bold text-muted text-uppercase">Company</Form.Label>
                            <Form.Select 
                                required 
                                className="bg-light border-0 py-2 shadow-none"
                                value={formData.companyId} 
                                onChange={e => setFormData({...formData, companyId: e.target.value})}
                                disabled={!!storedCompanyId && !editId} // Allow changing on Edit, but lock on New if Context exists
                            >
                                <option value="">Select Company...</option>
                                {companies.map(c => <option key={c.companyId} value={c.companyId}>{c.companyName}</option>)}
                            </Form.Select>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label className="small fw-bold text-muted text-uppercase">Location / Address</Form.Label>
                            <Form.Control 
                                as="textarea" 
                                rows={2} 
                                className="bg-light border-0 shadow-none"
                                value={formData.location} 
                                onChange={e => setFormData({...formData, location: e.target.value})} 
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label className="small fw-bold text-muted text-uppercase">Contact Number</Form.Label>
                            <Form.Control 
                                className="bg-light border-0 py-2 shadow-none"
                                value={formData.contactNumber} 
                                onChange={e => setFormData({...formData, contactNumber: e.target.value})} 
                            />
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer className="border-0 px-4 pb-4">
                        <Button variant="light" className="fw-bold px-4" onClick={() => setShowModal(false)}>Cancel</Button>
                        <Button type="submit" variant="success" className="fw-bold px-4 shadow-sm" disabled={submitting}>
                            {submitting ? 'Saving...' : 'រក្សាទុក (Save)'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            <style>{`
                .x-small { font-size: 0.7rem; }
            `}</style>
        </div>
    );
};

export default Branch;