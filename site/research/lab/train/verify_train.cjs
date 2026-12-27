// Verify the browser payload against every interval and the coverage manifest.
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
const dir = path.resolve(process.argv[2] || '.')
const read = name => fs.readFileSync(path.join(dir,name),'utf8')
const manifest = JSON.parse(read('coverage.json'))
for(const [file,sha] of Object.entries(manifest.sha256)){
  assert.equal(createHash('sha256').update(read(file)).digest('hex'),sha)
}
const database = JSON.parse(read('annotations.json')).database
const container = {window:{}}
vm.runInNewContext(read('train.js'),container,{timeout:4000})
const data = container.window.XRF_TRAIN
const expected = ['Right wrist','Right pocket','Glasses','Left wrist','Left pocket']
let seconds = 0, actions = 0, bytes = 0
const classes = new Set()
assert.equal(Object.keys(data).length,682)
assert.equal(Object.keys(database).length,682)
for(const [fn,entry] of Object.entries(database)){
  assert.equal(entry.subset,'train')
  const key = fn.replace(/\.h5$/,'')
  const traces = data[key]
  assert.deepEqual(Object.keys(traces),expected)
  let last = 0
  for(const {label,segment:[start,end]} of entry.annotations){
    assert.equal(start,last)
    assert(end>start && Number.isInteger(end))
    assert(/^[A-Za-z /]+$/.test(label))
    classes.add(label)
    last = end
    actions++
  }
  const duration = (last+1)/50
  assert(Number.isInteger(duration))
  assert.equal(entry.data_shape,'('+(last+1)+', 5, 6)')
  seconds += duration
  for(const name of expected){
    const text = traces[name]
    const buf = Buffer.from(text,'base64')
    assert.equal(buf.length,duration*10)
    assert.equal(buf.toString('base64'),text)
    assert(new Set(buf).size>=5)
    bytes += buf.length
  }
}
assert.equal(seconds,manifest.seconds)
assert.equal(actions,manifest.actions)
assert.equal(classes.size,30)
assert.equal(bytes,seconds*50)
console.log({recordings:Object.keys(data).length,seconds,actions,classes:classes.size,bytes})
