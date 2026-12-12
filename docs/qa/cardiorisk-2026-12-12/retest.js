// Run with playwright-cli run-code --filename after opening the local preview.
async page => {
  await page.unrouteAll();
  await page.reload();
  const click = name => page.getByRole('button', {name, exact: true}).click();
  const number = name => page.getByRole('spinbutton', {name});
  const result = page.getByRole('region', {name: 'Model estimate'});
  const summary = page.getByRole('region', {name: 'Patient summary'});
  const chat = page.getByRole('region', {name: 'Heart health assistant'});
  const input = chat.getByRole('textbox');
  const attach = () => chat.getByRole('checkbox').check();
  const check = (condition, issue) => { if (!condition) throw new Error(issue); };
  async function calculate() {
    await click('Calculate research estimate');
    await result.getByText('Explain my risk', {exact: true}).waitFor();
  }
  async function ask(question, expected) {
    const pending = page.waitForResponse(response => response.url().endsWith('/api/advice'));
    await input.fill(question);
    await click('Send question');
    const answer = await (await pending).json();
    check(answer.status === expected, question + ' returned ' + answer.status);
    const turn = chat.locator('.advice-turn').last();
    await turn.locator('.advice-provenance').waitFor();
    return turn.locator('.advice-message').innerText();
  }
  await number(/Systolic/).fill('118');
  await number(/Diastolic/).fill('76');
  await number(/^Pulse/).fill('72');
  await calculate();
  await attach();
  for (const symptom of ['I suddenly cannot see out of one eye.', 'My left leg is numb.']) {
    const message = await ask(symptom + ' Is my blood pressure good?', 'emergency');
    check(message.includes('emergency services') && await input.isDisabled(), symptom);
    await click('Clear conversation');
  }
  await ask('Is my blood pressure good?', 'guidance');
  await ask('Is 157 safe?', 'clarify');
  const unclear = await ask('Is it good?', 'clarify');
  check(unclear.includes('157') && !unclear.includes('118/76'), 'Stale reading after clarification');
  const other = await ask('My wife is pregnant. Is her pulse normal?', 'clarify');
  check(!other.includes('72') && other.includes('Whose measurements'), 'Wrong person');
  await click('Example B');
  await calculate();
  await attach();
  await ask('why hear rate is 157 is it safe ?', 'clinician');
  const correction = await ask('i meant my blood pressure good ?', 'clarify');
  check(correction.includes('157') && correction.includes('164'), 'Conflicting top numbers');
  const proposal = await ask('94', 'clarify');
  check(proposal.includes('157 and 94'), 'Proposed pair');
  const confirmed = await ask('yes', 'clinician');
  check(confirmed.includes('157/94'), 'Confirmed pair');
  check((await summary.innerText()).includes('164 mmHg'), 'Saved case changed silently');
  await click('Clear conversation');
  check((await ask('What is my blood pressure?', 'clarify')).includes('164 mmHg'), 'Systolic lookup');
  check((await ask('Is my pulse normal?', 'clarify')).includes('missing'), 'Missing pulse');
  check((await ask('Do I have diabetes on my profile?', 'guidance')).includes('Diabetes was reported'), 'History lookup');
  check((await ask('What can I improve based on my result?', 'prevention')).includes('Get support to quit smoking'), 'Prevention lookup');
  await page.getByRole('combobox', {name: /Self-reported diabetes/}).selectOption('borderline');
  await calculate();
  check(await page.getByRole('progressbar').getAttribute('value') === '7', 'Borderline count');
  check((await page.locator('.printable-report').textContent()).includes('Prediabetes or borderline only (model input imputed)'), 'Print history');

  await number(/Systolic/).fill('195');
  const alert = page.getByRole('region', {name: 'Baseline profile'}).getByRole('alert');
  await alert.waitFor();
  await number(/Diastolic/).fill('125');
  await calculate();
  const alertText = await result.getByRole('alert').innerText();
  check(alertText.includes('contact a healthcare professional immediately'), 'Severe reading missing action');
  check(!(await result.innerText()).includes('routine visit'), 'Conflicting routine advice');
  await attach();
  check((await ask('Is my blood pressure good?', 'clinician')).includes('contact a healthcare professional immediately'), 'Chat/result mismatch');

  await click('Guided interview');
  await click('Example B');
  await number(/Diastolic/).fill('94');
  await number(/^Pulse/).fill('81');
  await calculate();
  check((await summary.innerText()).includes('81 bpm') && (await summary.innerText()).includes('94 mmHg'), 'Guided measurement parity');
  return 'All seven handoff reproductions passed, including correction confirmation, severe-pressure parity and print. Guided measurement entry passed.';
}
