const { execFileSync } = require('node:child_process');

// xcode 4 generates identifiers with Node crypto. Guard against reintroducing
// the older uuid dependency and exercise the real project generator.
test('Xcode project identifiers use native UUIDs and retry collisions', () => {
  const result = JSON.parse(
    execFileSync(
      process.execPath,
      [
        '-e',
        `
 const crypto=require('node:crypto');
 const original=crypto.randomUUID;
 const project=require('xcode').project('unused.pbxproj');
 const existing='A'.repeat(24);
 project.hash={project:{objects:{PBXGroup:{[existing]:{}}}}};
 let calls=0;
 crypto.randomUUID=()=>++calls===1?'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa':original();
 const ids=Array.from({length:1000},()=>project.generateUuid());
 console.log(JSON.stringify({calls, unique:new Set(ids).size,valid:ids.every(id=>id!==existing&&/^[A-F0-9]{24}$/.test(id))}));
 `,
      ],
      { encoding: 'utf8' },
    ),
  );
  expect(result).toEqual({ calls: 1001, unique: 1000, valid: true });
  expect(require('xcode/package.json').dependencies).not.toHaveProperty('uuid');
});
