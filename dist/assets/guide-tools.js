(() => {
  const box = document.querySelector('[data-calc]')
  if (!box) return
  const fields = [...box.querySelectorAll('input,select')]
  const output = box.querySelector('output')
  const number = n => n.toLocaleString('en-US', {maximumFractionDigits: 3})
  const fixed = n => Math.round(n * 100) / 100
  const tools = {
    cart(slot, tablet, extra) {
      const mm = fixed(slot - tablet - extra)
      if (mm < 0) return number(-mm) + ' mm too thick. Try a slimmer case or change the strap position.'
      if (!mm) return 'No clearance. Allow room for insertion and removal.'
      return number(mm) + ' mm total clearance. Check the plug and cart door on a loaded cart.'
    },
    kit(kits, spares) {
      return number(kits + spares) + ' chargers in total. Order ' + number(kits) +
        ' cable and box sets, plus ' + number(spares) + ' protective packs for the spares.'
    },
    power(laptop, phone, total) {
      const required = fixed(laptop + phone)
      const gap = fixed(total - required)
      const result = number(required) + ' W required. '
      if (gap < 0) return result + number(-gap) + ' W short of the combined target.'
      return result + (gap ? number(gap) + ' W spare.' : 'No power to spare.') +
        ' Verify ' + number(laptop) + ' W + ' + number(phone) + ' W in the two-port output table.'
    },
    logo(face, margin, logo) {
      const width = fixed(face - 2 * margin)
      if (width <= 0) return 'The margins leave no printable area. Check the drawing or use a sleeve.'
      const gap = fixed(width - logo)
      return number(width) + ' mm usable. ' + (gap < 0 ? 'Logo is ' + number(-gap) +
        ' mm too wide.' : gap ? number(gap) + ' mm left across both sides.' : 'Exact fit with no extra tolerance.')
    },
    current(power, voltage) {
      const amps = power / voltage
      const start = number(power) + ' W ÷ ' + number(voltage) + ' V ≈ ' + number(amps) + ' A. '
      if (amps > 5) return start + 'Above the USB PD 5 A limit. Check the required profile.'
      if (voltage > 20) return start + 'Use an EPR-rated cable and verify EPR support at both ends.'
      if (amps > 3) return start + 'Choose an electronically marked 5 A cable. Confirm this output on the intended port.'
      return start + 'Within 3 A for current. Verify that the port actually offers this voltage and power.'
    }
  }
  const contact = document.querySelector('.guide-contact a')
  const baseDraft = contact.getAttribute('href')
  const defaults = fields.map(f => f.tagName === 'SELECT'
    ? [...f.options].find(option => option.defaultSelected).value
    : f.defaultValue)
  function update() {
    contact.setAttribute('href', baseDraft)
    const invalid = fields.find(f => !f.validity.valid)
    if (invalid) {
      output.textContent = invalid.labels[0].firstChild.textContent + ' — ' + invalid.validationMessage
      return
    }
    output.textContent = tools[box.dataset.calc](...fields.map(f => Number(f.value)))
    if (fields.some((field, i) => field.value !== defaults[i])) {
      const values = fields.map(f => f.labels[0].firstChild.textContent + ' — ' + f.value)
      const extra = ['', '', 'Calculator inputs for review', ...values].join('\r\n')
      // Escape spaces as %20 for mail apps that display plus signs literally.
      contact.setAttribute('href', baseDraft + encodeURIComponent(extra))
    }
  }
  box.querySelector('button').addEventListener('click', () => {
    fields.forEach((f, i) => { f.value = defaults[i] })
    update()
  })
  box.addEventListener('input', update)
  box.addEventListener('change', update)
  window.addEventListener('pageshow', update)
  update()
  box.hidden = false
})()
