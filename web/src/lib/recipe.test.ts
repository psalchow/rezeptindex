import { describe, expect, it } from 'vitest'
import { isSubheading, portionsLabel, splitTime } from './recipe'

describe('splitTime', () => {
  it('trennt Bezeichnung und Dauer am ersten Doppelpunkt', () => {
    expect(splitTime('Zubereitung: ca. 50 Minuten')).toEqual({ label: 'Zubereitung', value: 'ca. 50 Minuten' })
    expect(splitTime('Ziehen lassen: ca. 10 Minuten')).toEqual({ label: 'Ziehen lassen', value: 'ca. 10 Minuten' })
  })
  it('ohne Doppelpunkt: alles als Wert', () => {
    expect(splitTime('über Nacht')).toEqual({ label: '', value: 'über Nacht' })
  })
})

describe('portionsLabel', () => {
  it('kürzt "Zutaten für … :"', () => {
    expect(portionsLabel('Zutaten für 4 Personen:')).toBe('für 4 Personen')
    expect(portionsLabel('Zutaten für ca. 20 Stück')).toBe('für ca. 20 Stück')
  })
  it('lässt Unbekanntes stehen', () => {
    expect(portionsLabel('Ergibt 1 Kuchen')).toBe('Ergibt 1 Kuchen')
    expect(portionsLabel('')).toBe('')
  })
})

describe('isSubheading', () => {
  it('erkennt Zwischenüberschriften', () => {
    expect(isSubheading('Für die Sauce:')).toBe(true)
    expect(isSubheading('Außerdem:')).toBe(true)
    expect(isSubheading('400 g Prinzessbohnen')).toBe(false)
  })
})
