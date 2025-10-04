/* Simple smoke test: fetch index.html and check it's served (requires http-server run)
   This is not a full unit test runner; it's a sanity check script you can run with node.
*/
const http = require('http');
const fs = require('fs');

const options = { hostname: '127.0.0.1', port: 8080, path: '/index.html', method: 'GET' };

const req = http.request(options, res=>{
  console.log('STATUS', res.statusCode);
  if(res.statusCode!==200) process.exit(2);
  let data=''; res.on('data',c=>data+=c); res.on('end',()=>{
    if(data.includes('<title>Link2QR')) console.log('OK: index.html contains title'); else {console.error('FAIL: content unexpected'); process.exit(3)}
  });
});
req.on('error',e=>{console.error('ERR',e); process.exit(1)});
req.end();
