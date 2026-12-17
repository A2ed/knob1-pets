'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const bundles = { pip: 'local.codex.status', zuzu: 'local.codex.zuzu' }
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)

function configure(device, action, pet, backup, wait = sleep) {
  const { rpc, read } = device
  assert(['install', 'disable'].includes(action) && Object.hasOwn(bundles, pet))
  const bundle = bundles[pet]
  const folder = 'apps/' + bundle + '/'
  const files = ['app.py', 'manifest.json'].map(file =>
    [folder + file, fs.readFileSync(path.join(__dirname, pet, file))])
  const manifest = JSON.parse(files[1][1])
  assert.equal(manifest.bundle, bundle)
  const home = () => assert.equal(rpc('ui.active_screen').bundle, 'cc.worklouder.home', 'Select Home first')
  const active = () => rpc('appmgr.list_active').map(slot => slot.bundle)
  const installed = () => rpc('appmgr.list_installed').some(app => app.bundle === bundle && !app.native)
  function write(entries) {
    home()
    assert(entries.every(([, bytes]) => bytes.length > 0 && bytes.length <= 3072))
    const { tx } = rpc('fs.txbegin')
    assert(Number.isInteger(tx))
    for (const [file, bytes] of entries) {
      const ack = rpc('fs.writebin', { file, data: bytes.toString('base64'),
        append: true, offset: 0, completed: true, tx })
      assert.equal(ack.offset, 0)
      assert.equal(ack.bytes_written, bytes.length)
    }
    rpc('fs.txcommit', { tx })
    wait(2300)
    for (const [file, bytes] of entries) assert(read(file).equals(bytes), 'Readback failed for ' + file)
  }

  assert.equal(rpc('device.status').version, '0.6.0', 'Requires firmware 0.6.0')
  home()
  const registry = 'applist.json'
  const before = read(registry)
  const list = JSON.parse(before)
  const old = list.slots.map(slot => slot.bundle)
  assert(old.includes('cc.worklouder.home') && new Set(old).size === old.length)
  assert.deepEqual(active(), old)
  const exists = installed()
  if (exists) {
    for (const [file, bytes] of files) assert(read(file).equals(bytes), 'Different version present. Leaving it untouched.')
  } else {
    assert(!old.includes(bundle))
    assert(!rpc('fs.list').some(item => item.name.includes(bundle)), 'Existing widget files found')
  }
  if (old.includes(bundle) === (action === 'install')) return 'Already configured'
  if (action === 'install') {
    list.slots.push({ bundle, name: manifest.display_name })
  } else {
    list.slots = list.slots.filter(slot => slot.bundle !== bundle)
  }
  const after = Buffer.from(JSON.stringify(list, null, 2) + '\n')
  assert(after.length <= 3072)
  backup(before)
  if (!exists) {
    write(files)
    assert(installed(), 'Widget not detected')
  }
  assert(read(registry).equals(before), 'Widget list changed')
  try {
    write([[registry, after]])
    assert.deepEqual(active(), list.slots.map(slot => slot.bundle))
  } catch (error) {
    // Do not overwrite concurrent edits.
    if (read(registry).equals(after)) {
      write([[registry, before]])
      assert.deepEqual(active(), old)
    }
    throw error
  }
  return 'Verified dial entries: ' + list.slots.map(slot => slot.name).join(', ')
}

if (require.main === module) {
  const [action, pet] = process.argv.slice(2)
  if (!['install', 'disable'].includes(action) || !Object.hasOwn(bundles, pet)) {
    console.error('Usage: node pets.cjs install|disable pip|zuzu')
    process.exit(1)
  }
  const device = require('./usb.cjs')
  try {
    console.log(configure(device, action, pet, bytes => {
      const dir = path.join(__dirname, 'backups')
      fs.mkdirSync(dir, {recursive: true, mode: 0o700})
      const file = path.join(dir, Date.now() + '-applist.json')
      fs.writeFileSync(file, bytes, {flag: 'wx', mode: 0o600})
      console.log('Saved original widget list to', file)
    }))
  } finally { device.close() }
}
module.exports = { configure }
