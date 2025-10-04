import { Test, TestingModule } from '@nestjs/testing';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MessageType, MessageStatus } from '../database/entities/message.entity';
import { ConversationType } from '../database/entities/conversation.entity';
import {
  CreateMessageDto,
  UpdateMessageDto,
  MessageSearchDto,
  CreateConversationDto,
  UpdateConversationDto,
  ConversationSearchDto,
  MessageAnalyticsDto
} from './dto/message.dto';

describe('MessagesController', () => {
  let controller: MessagesController;
  let messagesService: MessagesService;

  const mockUser = {
    id: 'user-1',
    email: 'user1@example.com',
    username: 'user1'
  };

  const mockMessage = {
    id: 'msg-1',
    conversation_id: 'conv-1',
    sender_id: 'user-1',
    content: 'Hello world',
    type: MessageType.TEXT,
    read_by: [],
    delivered_to: ['user-2'],
    metadata: {},
    created_at: new Date(),
    updated_at: new Date()
  };

  const mockConversation = {
    id: 'conv-1',
    participants: ['user-1', 'user-2'],
    type: ConversationType.GENERAL_CHAT,
    last_message_at: new Date(),
    last_message_text: 'Hello',
    metadata: {},
    created_at: new Date(),
    updated_at: new Date()
  };

  const mockAnalytics: MessageAnalyticsDto = {
    total_messages: 100,
    messages_by_type: [
      { type: MessageType.TEXT, count: 80 },
      { type: MessageType.IMAGE, count: 20 }
    ],
    messages_by_status: [
      { status: MessageStatus.SENT, count: 90 },
      { status: MessageStatus.DELIVERED, count: 85 },
      { status: MessageStatus.READ, count: 70 }
    ],
    messages_by_priority: [
      { priority: 'normal' as any, count: 80 },
      { priority: 'high' as any, count: 20 }
    ],
    daily_message_trends: [
      { date: '2024-01-01', count: 50 },
      { date: '2024-01-02', count: 50 }
    ],
    hourly_message_trends: [
      { hour: 9, count: 10 },
      { hour: 10, count: 15 }
    ],
    top_emojis: [
      { emoji: '😀', count: 20 },
      { emoji: '👍', count: 15 }
    ],
    average_message_length: 25,
    media_message_percentage: 20,
    offer_message_percentage: 5,
    system_message_percentage: 10,
    deleted_message_percentage: 2,
    edited_message_percentage: 3,
    reaction_rate: 0.15,
    reply_rate: 0.25,
    forward_rate: 0.05,
    most_active_conversations: [
      { conversation_id: 'conv-1', message_count: 30 }
    ],
    most_active_users: [
      { user_id: 'user-1', message_count: 50 }
    ],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MessagesController],
      providers: [
        {
          provide: MessagesService,
          useValue: {
            createMessage: jest.fn(),
            getMessages: jest.fn(),
            getMessageById: jest.fn(),
            updateMessage: jest.fn(),
            deleteMessage: jest.fn(),
            addReaction: jest.fn(),
            markAsRead: jest.fn(),
            createConversation: jest.fn(),
            getConversations: jest.fn(),
            getConversationById: jest.fn(),
            updateConversation: jest.fn(),
            archiveConversation: jest.fn(),
            blockConversation: jest.fn(),
            unblockConversation: jest.fn(),
            markConversationAsRead: jest.fn(),
            getMessageAnalytics: jest.fn(),
            getConversationAnalytics: jest.fn(),
            searchMessages: jest.fn(),
            searchConversations: jest.fn()
          }
        }
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<MessagesController>(MessagesController);
    messagesService = module.get<MessagesService>(MessagesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createMessage', () => {
    it('should create a message', async () => {
      const createMessageDto: CreateMessageDto = {
        conversation_id: 'conv-1',
        content: 'Hello world',
        type: MessageType.TEXT
      };

      jest.spyOn(messagesService, 'createMessage').mockResolvedValue(mockMessage as any);

      const result = await controller.createMessage(createMessageDto, { user: mockUser } as any);

      expect(messagesService.createMessage).toHaveBeenCalledWith(createMessageDto, mockUser.id);
      expect(result).toEqual(mockMessage);
    });
  });

  describe('getMessages', () => {
    it('should get messages with search filters', async () => {
      const searchDto: MessageSearchDto = {
        conversation_id: 'conv-1',
        limit: 10,
        offset: 0
      };

      jest.spyOn(messagesService, 'getMessages').mockResolvedValue([mockMessage] as any);

      const result = await controller.getMessages(searchDto, { user: mockUser } as any);

      expect(messagesService.getMessages).toHaveBeenCalledWith(searchDto, mockUser.id);
      expect(result).toEqual([mockMessage]);
    });
  });

  describe('getMessageById', () => {
    it('should get message by id', async () => {
      jest.spyOn(messagesService, 'getMessageById').mockResolvedValue(mockMessage as any);

      const result = await controller.getMessageById('msg-1', { user: mockUser } as any);

      expect(messagesService.getMessageById).toHaveBeenCalledWith('msg-1', mockUser.id);
      expect(result).toEqual(mockMessage);
    });
  });

  describe('updateMessage', () => {
    it('should update message', async () => {
      const updateMessageDto: UpdateMessageDto = {
        content: 'Updated message'
      };

      jest.spyOn(messagesService, 'updateMessage').mockResolvedValue({
        ...mockMessage,
        content: 'Updated message'
      } as any);

      const result = await controller.updateMessage('msg-1', updateMessageDto, { user: mockUser } as any);

      expect(messagesService.updateMessage).toHaveBeenCalledWith('msg-1', updateMessageDto, mockUser.id);
      expect(result.content).toBe('Updated message');
    });
  });

  describe('deleteMessage', () => {
    it('should delete message', async () => {
      jest.spyOn(messagesService, 'deleteMessage').mockResolvedValue(undefined);

      await controller.deleteMessage('msg-1', { user: mockUser } as any, 'Test reason');

      expect(messagesService.deleteMessage).toHaveBeenCalledWith('msg-1', mockUser.id, 'Test reason');
    });
  });

  describe('addReaction', () => {
    it('should add reaction to message', async () => {
      jest.spyOn(messagesService, 'addReaction').mockResolvedValue(undefined);

      await controller.addReaction('msg-1', '😀', { user: mockUser } as any);

      expect(messagesService.addReaction).toHaveBeenCalledWith('msg-1', '😀', mockUser.id);
    });
  });

  describe('markAsRead', () => {
    it('should mark message as read', async () => {
      jest.spyOn(messagesService, 'markAsRead').mockResolvedValue(undefined);

      await controller.markAsRead('msg-1', { user: mockUser } as any);

      expect(messagesService.markAsRead).toHaveBeenCalledWith('msg-1', mockUser.id);
    });
  });

  describe('createConversation', () => {
    it('should create conversation', async () => {
      const createConversationDto: CreateConversationDto = {
        participant_2_id: 'user-2',
        type: ConversationType.GENERAL_CHAT
      };

      jest.spyOn(messagesService, 'createConversation').mockResolvedValue(mockConversation as any);

      const result = await controller.createConversation(createConversationDto, { user: mockUser } as any);

      expect(messagesService.createConversation).toHaveBeenCalledWith(createConversationDto, mockUser.id);
      expect(result).toEqual(mockConversation);
    });
  });

  describe('getConversations', () => {
    it('should get conversations with search filters', async () => {
      const searchDto: ConversationSearchDto = {
        participant_id: 'user-2',
        type: ConversationType.GENERAL_CHAT,
        limit: 10,
        offset: 0
      };

      jest.spyOn(messagesService, 'getConversations').mockResolvedValue([mockConversation] as any);

      const result = await controller.getConversations(searchDto, { user: mockUser } as any);

      expect(messagesService.getConversations).toHaveBeenCalledWith(searchDto, mockUser.id);
      expect(result).toEqual([mockConversation]);
    });
  });

  describe('getConversationById', () => {
    it('should get conversation by id', async () => {
      jest.spyOn(messagesService, 'getConversationById').mockResolvedValue(mockConversation as any);

      const result = await controller.getConversationById('conv-1', { user: mockUser } as any);

      expect(messagesService.getConversationById).toHaveBeenCalledWith('conv-1', mockUser.id);
      expect(result).toEqual(mockConversation);
    });
  });

  describe('updateConversation', () => {
    it('should update conversation', async () => {
      const updateConversationDto: UpdateConversationDto = {
        metadata: { group_name: 'Updated Group' }
      };

      jest.spyOn(messagesService, 'updateConversation').mockResolvedValue({
        ...mockConversation,
        metadata: { group_name: 'Updated Group' }
      } as any);

      const result = await controller.updateConversation('conv-1', updateConversationDto, { user: mockUser } as any);

      expect(messagesService.updateConversation).toHaveBeenCalledWith('conv-1', updateConversationDto, mockUser.id);
      expect(result.metadata.group_name).toBe('Updated Group');
    });
  });

  describe('archiveConversation', () => {
    it('should archive conversation', async () => {
      jest.spyOn(messagesService, 'archiveConversation').mockResolvedValue(undefined);

      await controller.archiveConversation('conv-1', { user: mockUser } as any);

      expect(messagesService.archiveConversation).toHaveBeenCalledWith('conv-1', mockUser.id);
    });
  });

  describe('blockConversation', () => {
    it('should block conversation', async () => {
      jest.spyOn(messagesService, 'blockConversation').mockResolvedValue(undefined);

      await controller.blockConversation('conv-1', { user: mockUser } as any, 'Spam');

      expect(messagesService.blockConversation).toHaveBeenCalledWith('conv-1', mockUser.id, 'Spam');
    });
  });

  describe('markConversationAsRead', () => {
    it('should mark conversation as read', async () => {
      jest.spyOn(messagesService, 'markConversationAsRead').mockResolvedValue(undefined);

      await controller.markConversationAsRead('conv-1', { user: mockUser } as any);

      expect(messagesService.markConversationAsRead).toHaveBeenCalledWith('conv-1', mockUser.id);
    });
  });

  describe('getMessageAnalytics', () => {
    it('should get message analytics', async () => {
      jest.spyOn(messagesService, 'getMessageAnalytics').mockResolvedValue(mockAnalytics);

      const result = await controller.getMessageAnalytics({ user: mockUser } as any, '2024-01-01', '2024-12-31');

      expect(messagesService.getMessageAnalytics).toHaveBeenCalledWith(
        mockUser.id,
        new Date('2024-01-01'),
        new Date('2024-12-31')
      );
      expect(result).toEqual(mockAnalytics);
    });
  });

  describe('getConversationMessages', () => {
    it('should get conversation messages', async () => {
      const searchDto: MessageSearchDto = {
        limit: 20,
        offset: 0
      };

      jest.spyOn(messagesService, 'getMessages').mockResolvedValue([mockMessage] as any);

      const result = await controller.getConversationMessages('conv-1', { user: mockUser } as any, searchDto);

      expect(messagesService.getMessages).toHaveBeenCalledWith(
        { ...searchDto, conversation_id: 'conv-1' },
        mockUser.id
      );
      expect(result).toEqual([mockMessage]);
    });
  });

  describe('getLatestMessages', () => {
    it('should get latest messages', async () => {
      jest.spyOn(messagesService, 'getMessages').mockResolvedValue([mockMessage] as any);

      const result = await controller.getLatestMessages('conv-1', { user: mockUser } as any, 20);

      expect(messagesService.getMessages).toHaveBeenCalledWith(
        {
          conversation_id: 'conv-1',
          limit: 20,
          sort_by: 'created_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockMessage]);
    });
  });

  describe('getUnreadMessages', () => {
    it('should get unread messages', async () => {
      jest.spyOn(messagesService, 'getMessages').mockResolvedValue([mockMessage] as any);

      const result = await controller.getUnreadMessages('conv-1', { user: mockUser } as any);

      expect(messagesService.getMessages).toHaveBeenCalledWith(
        {
          conversation_id: 'conv-1',
          status: 'sent' as any,
          sort_by: 'created_at',
          sort_order: 'ASC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockMessage]);
    });
  });

  describe('getOfferMessages', () => {
    it('should get offer messages', async () => {
      jest.spyOn(messagesService, 'getMessages').mockResolvedValue([mockMessage] as any);

      const result = await controller.getOfferMessages('conv-1', { user: mockUser } as any);

      expect(messagesService.getMessages).toHaveBeenCalledWith(
        {
          conversation_id: 'conv-1',
          is_offer_message: true,
          sort_by: 'created_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockMessage]);
    });
  });

  describe('getMediaMessages', () => {
    it('should get media messages', async () => {
      jest.spyOn(messagesService, 'getMessages').mockResolvedValue([mockMessage] as any);

      const result = await controller.getMediaMessages('conv-1', { user: mockUser } as any);

      expect(messagesService.getMessages).toHaveBeenCalledWith(
        {
          conversation_id: 'conv-1',
          is_media_message: true,
          sort_by: 'created_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockMessage]);
    });
  });

  describe('globalMessageSearch', () => {
    it('should perform global message search', async () => {
      jest.spyOn(messagesService, 'getMessages').mockResolvedValue([mockMessage] as any);

      const result = await controller.globalMessageSearch('hello', 20, { user: mockUser } as any);

      expect(messagesService.getMessages).toHaveBeenCalledWith(
        {
          search: 'hello',
          limit: 20,
          sort_by: 'created_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockMessage]);
    });
  });

  describe('searchOfferMessages', () => {
    it('should search offer messages', async () => {
      jest.spyOn(messagesService, 'getMessages').mockResolvedValue([mockMessage] as any);

      const result = await controller.searchOfferMessages({ user: mockUser } as any, 'offer', 20);

      expect(messagesService.getMessages).toHaveBeenCalledWith(
        {
          search: 'offer',
          is_offer_message: true,
          limit: 20,
          sort_by: 'created_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockMessage]);
    });
  });

  describe('searchMediaMessages', () => {
    it('should search media messages', async () => {
      jest.spyOn(messagesService, 'getMessages').mockResolvedValue([mockMessage] as any);

      const result = await controller.searchMediaMessages({ user: mockUser } as any, 'image', 20);

      expect(messagesService.getMessages).toHaveBeenCalledWith(
        {
          search: 'image',
          is_media_message: true,
          limit: 20,
          sort_by: 'created_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockMessage]);
    });
  });

  describe('getActiveConversations', () => {
    it('should get active conversations', async () => {
      jest.spyOn(messagesService, 'getConversations').mockResolvedValue([mockConversation] as any);

      const result = await controller.getActiveConversations({ user: mockUser } as any);

      expect(messagesService.getConversations).toHaveBeenCalledWith(
        {
          status: 'active' as any,
          sort_by: 'last_message_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockConversation]);
    });
  });

  describe('getUnreadConversations', () => {
    it('should get unread conversations', async () => {
      jest.spyOn(messagesService, 'getConversations').mockResolvedValue([mockConversation] as any);

      const result = await controller.getUnreadConversations({ user: mockUser } as any);

      expect(messagesService.getConversations).toHaveBeenCalledWith(
        {
          has_unread_messages: true,
          sort_by: 'last_message_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockConversation]);
    });
  });

  describe('getArchivedConversations', () => {
    it('should get archived conversations', async () => {
      jest.spyOn(messagesService, 'getConversations').mockResolvedValue([mockConversation] as any);

      const result = await controller.getArchivedConversations({ user: mockUser } as any);

      expect(messagesService.getConversations).toHaveBeenCalledWith(
        {
          is_archived: true,
          sort_by: 'last_message_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockConversation]);
    });
  });

  describe('getBlockedConversations', () => {
    it('should get blocked conversations', async () => {
      jest.spyOn(messagesService, 'getConversations').mockResolvedValue([mockConversation] as any);

      const result = await controller.getBlockedConversations({ user: mockUser } as any);

      expect(messagesService.getConversations).toHaveBeenCalledWith(
        {
          is_blocked: true,
          sort_by: 'blocked_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockConversation]);
    });
  });

  describe('getListingConversations', () => {
    it('should get listing conversations', async () => {
      jest.spyOn(messagesService, 'getConversations').mockResolvedValue([mockConversation] as any);

      const result = await controller.getListingConversations('listing-1', { user: mockUser } as any);

      expect(messagesService.getConversations).toHaveBeenCalledWith(
        {
          listing_id: 'listing-1',
          sort_by: 'last_message_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockConversation]);
    });
  });

  describe('getOrderConversations', () => {
    it('should get order conversations', async () => {
      jest.spyOn(messagesService, 'getConversations').mockResolvedValue([mockConversation] as any);

      const result = await controller.getOrderConversations('order-1', { user: mockUser } as any);

      expect(messagesService.getConversations).toHaveBeenCalledWith(
        {
          order_id: 'order-1',
          sort_by: 'last_message_at',
          sort_order: 'DESC'
        },
        mockUser.id
      );
      expect(result).toEqual([mockConversation]);
    });
  });

  describe('getMessageStatsSummary', () => {
    it('should get message stats summary', async () => {
      jest.spyOn(messagesService, 'getMessageAnalytics').mockResolvedValue(mockAnalytics);
      jest.spyOn(messagesService, 'getConversations').mockResolvedValue([
        { ...mockConversation, totalUnreadCount: 5, isActive: true, isArchived: false, isBlocked: false }
      ] as any);

      const result = await controller.getMessageStatsSummary({ user: mockUser } as any);

      expect(result).toHaveProperty('total_messages');
      expect(result).toHaveProperty('total_conversations');
      expect(result).toHaveProperty('unread_messages');
      expect(result).toHaveProperty('active_conversations');
      expect(result).toHaveProperty('archived_conversations');
      expect(result).toHaveProperty('blocked_conversations');
    });
  });

  describe('getConversationStats', () => {
    it('should get conversation stats', async () => {
      jest.spyOn(messagesService, 'getConversations').mockResolvedValue([
        { ...mockConversation, type: ConversationType.GENERAL_CHAT, status: 'active', message_count: 10 }
      ] as any);

      const result = await controller.getConversationStats({ user: mockUser } as any);

      expect(result).toHaveProperty('by_type');
      expect(result).toHaveProperty('by_status');
      expect(result).toHaveProperty('total_participants');
      expect(result).toHaveProperty('average_messages_per_conversation');
      expect(result).toHaveProperty('most_active_conversation');
    });
  });
});
