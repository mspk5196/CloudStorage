const fs = require('fs');
const path = require('path');

const modelsDir = path.join(__dirname, 'src', 'models');
const files = fs.readdirSync(modelsDir).filter(f => f.endsWith('.js'));

files.forEach(file => {
  let content = fs.readFileSync(path.join(modelsDir, file), 'utf8');

  // Replace getConnection with connect
  content = content.replace(/pool\.getConnection\(\)/g, 'pool.connect()');
  
  // Replace [[row]] with { rows: [row] }
  content = content.replace(/const\s+\[\[(.*?)\]\]\s*=\s*await\s+(pool|conn)\.query/g, 'const { rows: [$1] } = await $2.query');
  
  // Replace [rows] with { rows }
  content = content.replace(/const\s+\[(rows|created|existing|folder)\]\s*=\s*await\s+(pool|conn)\.query/g, 'const { rows: $1 } = await $2.query');
  
  // Replace [result] with result
  content = content.replace(/const\s+\[(result|wsResult|roleResult)\]\s*=\s*await\s+(pool|conn)\.query/g, 'const $1 = await $2.query');
  
  // Replace insertId with rows[0].id
  content = content.replace(/\.insertId/g, '.rows[0].id');

  // Replace affectedRows with rowCount
  content = content.replace(/\.affectedRows/g, '.rowCount');

  // Replace ? placeholders with $1, $2 inside query strings
  // We can just find all query(```...```) or query('...') and replace ? sequentially.
  // A simple way is to match the whole query call.
  // Actually, replacing all ? in the file is risky, but let's see. 
  // We know there's one ? in TaskModel.js ternary operator. 
  
  const chunks = content.split(/(pool\.query|conn\.query)/);
  for (let i = 0; i < chunks.length; i++) {
     if (chunks[i] === 'pool.query' || chunks[i] === 'conn.query') {
        // The next chunk is the arguments `( \` ... \`, [...] )`
        let paramIndex = 1;
        chunks[i+1] = chunks[i+1].replace(/\?/g, () => `$${paramIndex++}`);
     }
  }
  content = chunks.join('');
  
  // Wait, the above chunking only works if the ? is inside the query string or the params array. 
  // For TaskModel, the ternary is NOT in the query args, it's later in the file. So the chunking will NOT replace it! 
  // Actually, chunks[i+1] spans until the NEXT pool.query, so it includes the rest of the file!
  
  // Let's use a better approach for ?.
  // We will match strings inside backticks `` and replace ? in them.
  content = content.replace(/`([^`]*)`/g, (match) => {
    let paramIndex = 1;
    return match.replace(/\?/g, () => `$${paramIndex++}`);
  });
  
  // Replace query('SELECT ... ? ...') strings
  content = content.replace(/'SELECT([^']*)'/g, (match) => {
    let paramIndex = 1;
    return match.replace(/\?/g, () => `$${paramIndex++}`);
  });
  content = content.replace(/'UPDATE([^']*)'/g, (match) => {
    let paramIndex = 1;
    return match.replace(/\?/g, () => `$${paramIndex++}`);
  });
  content = content.replace(/'INSERT([^']*)'/g, (match) => {
    let paramIndex = 1;
    return match.replace(/\?/g, () => `$${paramIndex++}`);
  });
  content = content.replace(/'DELETE([^']*)'/g, (match) => {
    let paramIndex = 1;
    return match.replace(/\?/g, () => `$${paramIndex++}`);
  });

  // Append RETURNING id to INSERT statements inside backticks or quotes if they don't have it
  content = content.replace(/INSERT INTO ([a-zA-Z_]+)([^`]*?)(VALUES[^`]*?)(?=\s*`)/gi, (match, table, cols, vals) => {
     if (!match.includes('RETURNING')) {
        return match + ' RETURNING id';
     }
     return match;
  });

  // Replace boolean true/false in DeviceModel (IF statement to CASE WHEN)
  content = content.replace(/IF\(\$2 = 'ONLINE', CURRENT_TIMESTAMP, last_seen\)/g, "CASE WHEN $2 = 'ONLINE' THEN CURRENT_TIMESTAMP ELSE last_seen END");

  fs.writeFileSync(path.join(modelsDir, file), content);
  console.log(`Updated ${file}`);
});
