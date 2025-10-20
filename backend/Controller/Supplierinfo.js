import sql from 'mssql';
import { poolPromise } from '../Database.js';

// get API 



export const getSuppliers = async (req, res) => {
  try {
    let pool = await poolPromise;
    let result = await pool.request().query(`
      SELECT 
        Supplier AS SupplierName,
        SupplierNumber AS SupplierContact,
        SUM(CAST(Stock AS INT)) AS Stock,
        SUM(CAST(TotalPayment AS FLOAT)) AS TotalPayment,
        SUM(CAST(PaidAmount AS FLOAT)) AS Paid,
        SUM(CAST(TotalPayment AS FLOAT)) - SUM(CAST(PaidAmount AS FLOAT)) AS RemainingPayment
      FROM Products
      GROUP BY Supplier, SupplierNumber
    `);

    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching suppliers:', error);
    res.status(500).json({ message: 'Error fetching supplier data' });
  }
};



// update API 

export const updateSupplier = async (req, res) => {
  console.log('=== UPDATE SUPPLIER DEBUG ===');
  console.log('Request body:', req.body);
  
  const { Supplier, SupplierNumber, NewSupplierName, NewSupplierContact, TotalPayment, PaidAmount } = req.body;

  try {
    let pool = await poolPromise;

    // First check if the supplier exists
    const checkResult = await pool.request()
      .input('CheckSupplier', sql.NVarChar, Supplier)
      .input('CheckSupplierNumber', sql.NVarChar, SupplierNumber)
      .query(`
        SELECT COUNT(*) as count FROM Products 
        WHERE Supplier = @CheckSupplier AND SupplierNumber = @CheckSupplierNumber
      `);

    console.log('Records found:', checkResult.recordset[0].count);

    if (checkResult.recordset[0].count === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Supplier not found in database' 
      });
    }

    // Perform the update
    const result = await pool.request()
      .input('Supplier', sql.NVarChar, Supplier)
      .input('SupplierNumber', sql.NVarChar, SupplierNumber)
      .input('NewSupplierName', sql.NVarChar, NewSupplierName)
      .input('NewSupplierContact', sql.NVarChar, NewSupplierContact)
      .input('TotalPayment', sql.Float, TotalPayment)
      .input('PaidAmount', sql.Float, PaidAmount)
      .query(`
        UPDATE Products
        SET 
          Supplier = @NewSupplierName,
          SupplierNumber = @NewSupplierContact,
          TotalPayment = @TotalPayment,
          PaidAmount = @PaidAmount
        WHERE Supplier = @Supplier AND SupplierNumber = @SupplierNumber
      `);

    console.log('Update result - Rows affected:', result.rowsAffected[0]);

    // Check if update was successful
    if (result.rowsAffected[0] > 0) {
      res.json({ 
        success: true, 
        message: `Successfully updated ${result.rowsAffected[0]} records` 
      });
    } else {
      res.status(400).json({ 
        success: false, 
        message: 'No records were updated - supplier may not exist' 
      });
    }
  } catch (error) {
    console.error('Error updating supplier:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating supplier data',
      error: error.message
    });
  }
};





// delete API

export const deleteSupplier = async (req, res) => {
  const { SupplierName, SupplierContact } = req.body;

  try {
    let pool = await poolPromise;

    await pool.request()
      .input('Supplier', sql.NVarChar, SupplierName)
      .input('SupplierNumber', sql.NVarChar, SupplierContact)
      .query(`
        DELETE FROM Products
        WHERE Supplier = @Supplier AND SupplierNumber = @SupplierNumber
      `);

    res.json({ message: 'Supplier deleted successfully' });
  } catch (error) {
    console.error('Error deleting supplier:', error);
    res.status(500).json({ message: 'Error deleting supplier data' });
  }
};
