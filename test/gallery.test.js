import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { browseTools, inspectEditor } from '../src/tool-gallery.js';

test('project tools in an offline Chrome fixture', {skip: !process.env.FLOW_TEST_CHROME}, async t=>{
  const browser=await chromium.launch({executablePath:process.env.FLOW_TEST_CHROME});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  const root='https://flow.google.com/project/test';
  let extra='';
  await page.route('**/*',route=>{
    const url=route.request().url();
    const body=url===root ? '<a href="/project/test/tools">Tools</a>' :
      url===root+'/tools' ? `<a href="tools/image"><h3>Image Extractor</h3>Details</a>
        <flow-tool-card><h2>SVG Editor</h2><button onclick="location.href='tools/svg'">Open</button></flow-tool-card>
        <a href="https://other.example/tools/malicious">External</a>
        <button>Generate</button>${extra}` :
      '<main><input aria-label="Source" value="private"><button disabled>Run</button></main>';
    return route.fulfill({contentType:'text/html',body});
  });
  await page.goto(root);
  const result=await browseTools(page,{query:'svg'});
  assert.deepEqual(result.visible_tools,['SVG Editor']);
  assert.deepEqual(result.matches.image_extractor,['Image Extractor']);
  await assert.rejects(browseTools(page,{name:'Generate'}),/No matching/);
  assert.equal((await browseTools(page,{name:'image_extractor'})).opened,'Image Extractor');
  await assert.rejects(browseTools(page),/unsaved/);
  await page.goto(root+'/tools');
  const editor=await browseTools(page,{name:'svg_editor'});
  assert.equal(page.url(),root+'/tools/svg');
  assert.equal(editor.controls[1].disabled,true);
  assert(!JSON.stringify(await inspectEditor(page)).includes('private'));
  extra='<a href="tools/clone">SVG Editor</a>';
  await page.goto(root+'/tools');
  await assert.rejects(browseTools(page,{name:'SVG Editor'}),/Ambiguous/);
});
