require('dotenv').config();
const { User, Payment } = require('./models');

async function testAdminPaymentAPI() {
  try {
    console.log('🧪 Testing Admin Payment API Logic...');
    
    // Test the same logic as in the controller
    const whereClause = {
      userType: 'student',
      isActive: true
    };

    console.log('📋 Where clause:', whereClause);

    const students = await User.findAndCountAll({
      where: whereClause,
      attributes: [
        'id', 'firstName', 'lastName', 'studentId', 'email', 'department', 
        'totalFees', 'payableFees', 'paidAmount', 'scholarship', 'semester',
        'lastPaymentDate', 'lastPaymentAmount', 'createdAt'
      ],
      limit: 10,
      offset: 0,
      order: [['firstName', 'ASC']],
      include: [{
        model: Payment,
        as: 'payments',
        attributes: ['id', 'amount', 'paymentDate', 'paymentMethod', 'paymentStatus'],
        where: { isActive: true },
        required: false
      }]
    });

    console.log(`👥 Found ${students.count} students`);
    console.log('📊 Students data:', JSON.stringify(students.rows.map(s => s.toJSON()), null, 2));

    // Calculate payment statistics
    const studentsWithStats = students.rows.map(student => {
      const totalFees = parseFloat(student.totalFees) || 0;
      const payableFees = parseFloat(student.payableFees) || totalFees;
      const paidAmount = parseFloat(student.paidAmount) || 0;
      const pendingAmount = payableFees - paidAmount;
      
      return {
        ...student.toJSON(),
        pendingAmount,
        paymentProgress: payableFees > 0 ? ((paidAmount / payableFees) * 100).toFixed(2) : 0,
        paymentStatus: pendingAmount <= 0 ? 'Fully Paid' : 
                      paidAmount > 0 ? 'Partial' : 'Not Paid'
      };
    });

    console.log('💰 Students with payment stats:', JSON.stringify(studentsWithStats, null, 2));

    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testAdminPaymentAPI();
