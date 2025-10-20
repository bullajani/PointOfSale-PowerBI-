// Users.js
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Sidebar from './sidebar';
import './CSS/getUsers.css'; 

export default function Users() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
  const [searchTerm, setSearchTerm] = useState('');

  // Check user role on component mount
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = () => {
    console.log('Fetching users from API...');
    
    axios.get('http://localhost:3001/api/auth/staff')
      .then((response) => {
        console.log('API Response:', response.data);
        if (response.data.success) {
          const staffData = response.data.staff || response.data.users || [];
          const userArray = Array.isArray(staffData) ? staffData : [];
          console.log('Staff array:', userArray);
          setUsers(userArray);
          setFilteredUsers(userArray);
          setError('');
        } else {
          setError(response.data.message || 'No users found');
          setUsers([]);
          setFilteredUsers([]);
        }
      })
      .catch((err) => {
        console.error('Fetch error:', err);
        
        if (err.response?.status === 404) {
          setError('Staff endpoint not found. Please check server configuration.');
        } else if (err.response?.status === 500) {
          setError('Server error. Please try again later.');
        } else if (err.code === 'ECONNREFUSED') {
          setError('Cannot connect to server. Please check if the server is running.');
        } else {
          setError(err.response?.data?.message || 'Failed to fetch users');
        }
        
        setUsers([]);
        setFilteredUsers([]);
      });
  };

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(user => 
        user.Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.Email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.Role.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
    setCurrentPage(1);
  }, [searchTerm, users]);

  const deleteUser = (userId, userName) => {
    // Check if user is Cashier - prevent deletion
    if (currentUser.role === 'Cashier') {
      alert('❌ Access Denied!\n\nCashiers cannot delete staff members.\nOnly Admins and Managers have permission to delete staff accounts.');
      return;
    }

    // Additional checks for Admin/Manager
    if (currentUser.role !== 'Admin' && currentUser.role !== 'Manager') {
      alert('Access denied. Only Admins and Managers can delete staff members.');
      return;
    }

    // Prevent managers from deleting other managers or admins
    const userToDelete = users.find(user => user.Id === userId);
    if (currentUser.role === 'Manager' && (userToDelete?.Role === 'Admin' || userToDelete?.Role === 'Manager')) {
      alert('Access denied. Managers can only delete Cashier accounts.');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${userName}?`)) {
      const token = localStorage.getItem('token');
      
      console.log('Attempting to delete user with ID:', userId);
      
      axios.delete(`http://localhost:3001/api/auth/staff/${userId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      .then((response) => {
        console.log('Delete response:', response.data);
        
        if (response.data.success === true) {
          fetchUsers();
          alert('Staff member deleted successfully');
        } else {
          alert(response.data.message || 'Failed to delete user');
        }
      })
      .catch((err) => {
        console.error('Delete error:', err);
        const errorMessage = err.response?.data?.message || 'Failed to delete user';
        alert(errorMessage);
      });
    }
  };

  // Check if current user can delete a specific user
  const canDeleteUser = (userRole) => {
    // Cashiers cannot delete anyone
    if (currentUser.role === 'Cashier') {
      return false;
    }
    
    if (currentUser.role === 'Admin') {
      return userRole !== 'Admin'; // Admins can delete everyone except other admins
    }
    if (currentUser.role === 'Manager') {
      return userRole === 'Cashier'; // Managers can only delete cashiers
    }
    return false;
  };

  // Get appropriate title for delete button based on user role
  const getDeleteButtonTitle = (userRole) => {
    if (currentUser.role === 'Cashier') {
      return 'Cashiers cannot delete staff members';
    }
    if (currentUser.role === 'Manager' && userRole !== 'Cashier') {
      return 'Managers can only delete Cashier accounts';
    }
    if (userRole === 'Admin') {
      return 'Cannot delete Admin accounts';
    }
    return `Delete ${userRole}`;
  };

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);
  const nextPage = () => currentPage < totalPages && setCurrentPage(prev => prev + 1);
  const prevPage = () => currentPage > 1 && setCurrentPage(prev => prev - 1);

  return (
    <div className="main">
      <Sidebar />
      <div className="main-content">
        <div className="users-container">
          <h2>Staff Management</h2>
          
          {/* Role-based information display */}
          {currentUser.role === 'Cashier' && (
            <div style={{ 
              background: '#fff3cd', 
              border: '1px solid #ffeaa7', 
              color: '#856404', 
              padding: '12px', 
              borderRadius: '5px', 
              marginBottom: '20px',
              fontSize: '14px'
            }}>
              <strong>📋 Cashier View:</strong> You can view staff information but cannot delete staff members. Contact an Admin or Manager for staff management needs.
            </div>
          )}
          
          {currentUser.role === 'Manager' && (
            <div style={{ 
              background: '#d1ecf1', 
              border: '1px solid #bee5eb', 
              color: '#0c5460', 
              padding: '12px', 
              borderRadius: '5px', 
              marginBottom: '20px',
              fontSize: '14px'
            }}>
              <strong>👔 Manager Access:</strong> You can view all staff but only delete Cashier accounts.
            </div>
          )}
          
          {/* Search Section */}
          <div className="search-section">
            <input
              type="text"
              placeholder="Search by name, email, or role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          {error && <p className="error">{error}</p>}
          
          {/* User count display */}
          <p style={{ marginBottom: '15px', color: '#666' }}>
            Showing {currentUsers.length} of {filteredUsers.length} users
            {searchTerm && ` (filtered from ${users.length} total)`}
          </p>
          
          <table className="users-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(currentUsers) && currentUsers.length > 0 ? (
                currentUsers.map((user, index) => (
                  <tr key={user.Id || index}>
                    <td>{user.Name}</td>
                    <td>{user.Email}</td>
                    <td>
                      <span className={`role-badge role-${user.Role.toLowerCase()}`}>
                        {user.Role}
                      </span>
                    </td>
                    <td>
                      {canDeleteUser(user.Role) ? (
                        <button
                          onClick={() => deleteUser(user.Id, user.Name)} 
                          className="action-btn delete"
                          title={getDeleteButtonTitle(user.Role)}
                        >
                          Delete
                        </button>
                      ) : (
                        <button
                          className="action-btn delete disabled"
                          disabled
                          title={getDeleteButtonTitle(user.Role)}
                          style={{
                            backgroundColor: '#6c757d',
                            cursor: 'not-allowed',
                            opacity: 0.6
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="4" className="no-data">No users found</td></tr>
              )}
            </tbody>
          </table>

          {/* Pagination Controls */}
          {filteredUsers.length > 0 && (
            <div className="pagination">
              <button onClick={prevPage} className="pagination-btn" disabled={currentPage === 1}>
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => (
                <button
                  key={i + 1}
                  onClick={() => paginate(i + 1)}
                  className={`pagination-btn ${currentPage === i + 1 ? 'active' : ''}`}
                >
                  {i + 1}
                </button>
              ))}
              <button onClick={nextPage} className="pagination-btn" disabled={currentPage === totalPages}>
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}