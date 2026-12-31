import { expect, test } from 'vitest'
import { websiteUrl } from './links'

test('a website opens whether or not it was typed with https', () => {
  expect(websiteUrl('kestrel.example')).toBe('https://kestrel.example')
  expect(websiteUrl('http://kestrel.example')).toBe('http://kestrel.example')
})

test('a website can never run a script', () => {
  expect(websiteUrl('javascript:alert(1)')).toBe('https://javascript:alert(1)')
})
