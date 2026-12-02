const fs = require('node:fs');
const { spawn } = require('node:child_process');
const path = require('node:path');

const bundledPython = 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/python/python.exe';
const command = fs.existsSync(bundledPython) ? bundledPython : 'python';
const entry = path.join(__dirname, '..', 'serve.py');
const child = spawn(command, [entry, '8426'], { windowsHide: true });

child.stdout.on('data', chunk => {
  process.stdout.write('Shim running at ' + chunk.toString());
  process.stdout.write('Windows account: ' + process.env.USERDOMAIN + '\\' + process.env.USERNAME + '\n');
  process.stdout.write('System time: ' + new Date().toLocaleString('en-GB') + '\n');
});
child.stderr.pipe(process.stderr);
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code || 0; });
for (const signal of ['SIGINT','SIGTERM']) process.once(signal, () => child.kill());
