import { Router } from 'express';
import { createConversation, listContacts, listConversations, listMessages, listUsers, markRead, sendMessage, syncContacts, updateContact, updateProfile } from '../controllers/chatController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/users', listUsers);
router.get('/contacts', listContacts);
router.post('/contacts/sync', syncContacts);
router.patch('/contacts/:contactId', updateContact);
router.patch('/profile', updateProfile);
router.get('/conversations', listConversations);
router.post('/conversations', createConversation);
router.get('/conversations/:conversationId/messages', listMessages);
router.post('/conversations/:conversationId/messages', sendMessage);
router.patch('/conversations/:conversationId/read', markRead);
export default router;
