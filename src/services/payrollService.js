import { isFirebaseConfigured } from '../lib/firebase'
import * as firestoreBackend from './firestorePayrollService'
import * as localBackend from './localPayrollService'

const backend = isFirebaseConfigured() ? firestoreBackend : localBackend

export const listPayrollEntries = backend.listPayrollEntries
export const savePayrollEntry = backend.savePayrollEntry
