/**
 * Tầng dữ liệu sự kiện lịch (module Lịch — Phase 11).
 *
 * Toàn bộ UI chỉ gọi các hàm trong file này.
 * - Firebase đã cấu hình → Cloud Firestore
 * - Chưa cấu hình → localStorage (development fallback)
 */

import { isFirebaseConfigured } from '../lib/firebase'
import * as firestoreBackend from './firestoreEventService'
import * as localBackend from './localEventService'
import * as notificationService from './notificationService'

const backend = isFirebaseConfigured() ? firestoreBackend : localBackend

export const listEvents = backend.listEvents
export const createEvent = backend.createEvent
export const updateEvent = backend.updateEvent
export const deleteEvent = backend.deleteEvent

export async function deleteEventWithNotifications(id, notificationInputs = []) {
	if (isFirebaseConfigured()) {
		const result = await firestoreBackend.deleteEventWithNotifications(id, notificationInputs)
		notificationService.sendNotificationEmails(result.notifications)
		return result.id
	}

	await localBackend.deleteEvent(id)
	try {
		await notificationService.createNotifications(notificationInputs)
	} catch (error) {
		console.error('[eventService] Đã xóa sự kiện nhưng không tạo được notification:', error)
	}
	return id
}
