import sql from 'mssql';
import { poolPromise } from '../Database.js';

export const getAllStaff = async (req, res) => {
  try {
    console.log('Fetching all staff...'); // Debug log
    
    const pool = await poolPromise;
    // Use 'Id' instead of 'StaffID' since your table has 'Id' as primary key
    const result = await pool.request()
      .query('SELECT Id, Name, Email, Role, CreatedAt FROM Staff ORDER BY CreatedAt DESC');

    console.log('Staff data fetched:', result.recordset); // Debug log

    res.status(200).json({ 
      success: true, 
      staff: result.recordset 
    });
  } catch (err) {
    console.error('Error fetching staff:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving staff members' 
    });
  }
};

export const deleteStaff = async (req, res) => {
  const { id } = req.params;

  try {
    // First, check if the requesting user has permission to delete staff
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    // Verify JWT token and extract user info
    const jwt = await import('jsonwebtoken');
    const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'your_secret_key');
    
    console.log('Decoded user:', decoded); // Debug log
    console.log('Staff ID to delete:', id); // Debug log
    
    // Check if user has admin/manager role
    if (decoded.role !== 'Admin' && decoded.role !== 'Manager') {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. Only Admins and Managers can delete staff members.' 
      });
    }

    const pool = await poolPromise;

    // Check if the staff member exists - Use 'Id' instead of 'StaffID'
    const checkStaff = await pool.request()
      .input('Id', sql.Int, parseInt(id))
      .query('SELECT * FROM Staff WHERE Id = @Id');

    console.log('Check staff result:', checkStaff.recordset); // Debug log

    if (checkStaff.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Staff member not found' });
    }

    // Prevent self-deletion - Use 'Id' field
    if (checkStaff.recordset[0].Id === decoded.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }

    // Delete the staff member - Use 'Id' instead of 'StaffID'
    const deleteResult = await pool.request()
      .input('Id', sql.Int, parseInt(id))
      .query('DELETE FROM Staff WHERE Id = @Id');

    console.log('Delete result:', deleteResult); // Debug log

    if (deleteResult.rowsAffected[0] > 0) {
      res.status(200).json({ success: true, message: 'Staff member deleted successfully' });
    } else {
      res.status(400).json({ success: false, message: 'Failed to delete staff member' });
    }

  } catch (err) {
    console.error('Error deleting staff:', err);
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }
    res.status(500).json({ success: false, message: 'Error deleting staff member' });
  }
};
