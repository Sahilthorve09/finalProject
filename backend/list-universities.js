require('dotenv').config();
const { sequelize } = require('./config/database');
const { University, Department } = require('./models');

async function main(){
  try {
    await sequelize.authenticate();
    const list = await University.findAll({
      order: [['name','ASC']],
      include: [{ model: Department, as: 'departments', required: false }]
    });
    console.log('Universities:', list.map(u => ({ id: u.id, name: u.name, code: u.code, isActive: u.isActive, deps: u.departments?.length })));
  } catch(e){
    console.error('Error:', e);
  } finally {
    await sequelize.close();
  }
}
main();
