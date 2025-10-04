import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MessagesService } from './messages.service';
import { Message, MessageType } from '../database/entities/message.entity';
import { Conversation, ConversationType } from '../database/entities/conversation.entity';
import { User } from '../database/entities/user.entity';
import { Listing, ListingStatus } from '../database/entities/listing.entity';
import { Order, OrderStatus } from '../database/entities/order.entity';
import {
  CreateMessageDto,
  UpdateMessageDto,
  MessageSearchDto,
  CreateConversationDto,
  UpdateConversationDto,
  ConversationSearchDto,
  MessageAnalyticsDto
} from './dto/message.dto';

describe('MessagesService', () => {
  let service: MessagesService;
  let messageRepository: Repository<Message>;
  let conversationRepository: Repository<Conversation>;
  let userRepository: Repository<User>;
  let listingRepository: Repository<Listing>;
  let orderRepository: Repository<Order>;

  const mockUser1 = {
    id: 'user-1',
    email: 'user1@example.com',
    username: 'user1'
  };

  const mockUser2 = {
    id: 'user-2',
    email: 'user2@example.com',
    username: 'user2'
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

  const mockListing = {
    id: 'listing-1',
    title: 'Test Listing',
    price: 1000,
    status: ListingStatus.ACTIVE,
    seller_id: 'user-2',
    seller_info: {
      seller_name: 'User 2',
      seller_username: 'user2'
    }
  };

  const mockOrder = {
    id: 'order-1',
    order_number: 'ORD-123',
    status: OrderStatus.PENDING,
    buyer_id: 'user-1',
    total_amount: 1000
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MessagesService,
        {
          provide: getRepositoryToken(Message),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            createQueryBuilder: jest.fn(() => ({
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              leftJoinAndSelect: jest.fn().mockReturnThis(),
              orderBy: jest.fn().mockReturnThis(),
              limit: jest.fn().mockReturnThis(),
              offset: jest.fn().mockReturnThis(),
              getMany: jest.fn(),
              getOne: jest.fn(),
              getCount: jest.fn()
            }))
          }
        },
        {
          provide: getRepositoryToken(Conversation),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            createQueryBuilder: jest.fn(() => ({
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              leftJoinAndSelect: jest.fn().mockReturnThis(),
              orderBy: jest.fn().mockReturnThis(),
              limit: jest.fn().mockReturnThis(),
              offset: jest.fn().mockReturnThis(),
              getMany: jest.fn(),
              getOne: jest.fn(),
              getCount: jest.fn()
            }))
          }
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
            find: jest.fn()
          }
        },
        {
          provide: getRepositoryToken(Listing),
          useValue: {
            findOne: jest.fn(),
            find: jest.fn()
          }
        },
        {
          provide: getRepositoryToken(Order),
          useValue: {
            findOne: jest.fn(),
            find: jest.fn()
          }
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const config = {
                'MESSAGE_RETENTION_DAYS': 30,
                'MAX_MESSAGE_LENGTH': 2000,
                'MAX_MEDIA_SIZE': 10485760,
                'ENABLE_MESSAGE_ANALYTICS': true
              };
              return config[key];
            })
          }
        }
      ],
    }).compile();

    service = module.get<MessagesService>(MessagesService);
    messageRepository = module.get<Repository<Message>>(getRepositoryToken(Message));
    conversationRepository = module.get<Repository<Conversation>>(getRepositoryToken(Conversation));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    listingRepository = module.get<Repository<Listing>>(getRepositoryToken(Listing));
    orderRepository = module.get<Repository<Order>>(getRepositoryToken(Order));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createMessage', () => {
    it('should create a message successfully', async () => {
      const createMessageDto: CreateMessageDto = {
        conversation_id: 'conv-1',
        content: 'Hello world',
        type: MessageType.TEXT
      };

      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);
      jest.spyOn(messageRepository, 'create').mockReturnValue(mockMessage as any);
      jest.spyOn(messageRepository, 'save').mockResolvedValue(mockMessage as any);
      jest.spyOn(conversationRepository, 'update').mockResolvedValue(undefined);

      const result = await service.createMessage(createMessageDto, 'user-1');

      expect(conversationRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'conv-1' },
        relations: ['participant_users']
      });
      expect(messageRepository.create).toHaveBeenCalled();
      expect(messageRepository.save).toHaveBeenCalled();
      expect(result).toEqual(mockMessage);
    });

    it('should throw NotFoundException if conversation not found', async () => {
      const createMessageDto: CreateMessageDto = {
        conversation_id: 'conv-1',
        content: 'Hello world',
        type: MessageType.TEXT
      };

      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(null);

      await expect(service.createMessage(createMessageDto, 'user-1'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if user not participant', async () => {
      const createMessageDto: CreateMessageDto = {
        conversation_id: 'conv-1',
        content: 'Hello world',
        type: MessageType.TEXT
      };

      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);

      await expect(service.createMessage(createMessageDto, 'user-3'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('getMessageById', () => {
    it('should return message if user is participant', async () => {
      jest.spyOn(messageRepository, 'findOne').mockResolvedValue(mockMessage as any);
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);

      const result = await service.getMessageById('msg-1', 'user-1');

      expect(result).toEqual(mockMessage);
    });

    it('should throw NotFoundException if message not found', async () => {
      jest.spyOn(messageRepository, 'findOne').mockResolvedValue(null);

      await expect(service.getMessageById('msg-1', 'user-1'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if user not participant', async () => {
      jest.spyOn(messageRepository, 'findOne').mockResolvedValue(mockMessage as any);
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);

      await expect(service.getMessageById('msg-1', 'user-3'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('updateMessage', () => {
    it('should update message if user is sender', async () => {
      const updateMessageDto: UpdateMessageDto = {
        content: 'Updated message'
      };

      jest.spyOn(messageRepository, 'findOne').mockResolvedValue(mockMessage as any);
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);
      jest.spyOn(messageRepository, 'update').mockResolvedValue(undefined);
      jest.spyOn(messageRepository, 'findOne').mockResolvedValue({
        ...mockMessage,
        content: 'Updated message'
      } as any);

      const result = await service.updateMessage('msg-1', updateMessageDto, 'user-1');

      expect(messageRepository.update).toHaveBeenCalledWith('msg-1', {
        content: 'Updated message',
        updated_at: expect.any(Date)
      });
      expect(result.content).toBe('Updated message');
    });

    it('should throw ForbiddenException if user is not sender', async () => {
      const updateMessageDto: UpdateMessageDto = {
        content: 'Updated message'
      };

      jest.spyOn(messageRepository, 'findOne').mockResolvedValue(mockMessage as any);
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);

      await expect(service.updateMessage('msg-1', updateMessageDto, 'user-2'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('deleteMessage', () => {
    it('should delete message if user is sender', async () => {
      jest.spyOn(messageRepository, 'findOne').mockResolvedValue(mockMessage as any);
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);
      jest.spyOn(messageRepository, 'update').mockResolvedValue(undefined);

      await service.deleteMessage('msg-1', 'user-1', 'Test reason');

      expect(messageRepository.update).toHaveBeenCalledWith('msg-1', {
        is_deleted: true,
        deleted_at: expect.any(Date),
        deleted_by: 'user-1',
        deletion_reason: 'Test reason'
      });
    });

    it('should throw ForbiddenException if user is not sender', async () => {
      jest.spyOn(messageRepository, 'findOne').mockResolvedValue(mockMessage as any);
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);

      await expect(service.deleteMessage('msg-1', 'user-2', 'Test reason'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('createConversation', () => {
    it('should create conversation successfully', async () => {
      const createConversationDto: CreateConversationDto = {
        participant_2_id: 'user-2',
        type: ConversationType.GENERAL_CHAT
      };

      jest.spyOn(userRepository, 'find').mockResolvedValue([mockUser1, mockUser2] as any);
      jest.spyOn(conversationRepository, 'create').mockReturnValue(mockConversation as any);
      jest.spyOn(conversationRepository, 'save').mockResolvedValue(mockConversation as any);

      const result = await service.createConversation(createConversationDto, 'user-1');

      expect(conversationRepository.create).toHaveBeenCalled();
      expect(conversationRepository.save).toHaveBeenCalled();
      expect(result).toEqual(mockConversation);
    });

    it('should throw BadRequestException if participants not found', async () => {
      const createConversationDto: CreateConversationDto = {
        participant_2_id: 'user-3',
        type: ConversationType.GENERAL_CHAT
      };

      jest.spyOn(userRepository, 'find').mockResolvedValue([mockUser1] as any);

      await expect(service.createConversation(createConversationDto, 'user-1'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('getConversationById', () => {
    it('should return conversation if user is participant', async () => {
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);

      const result = await service.getConversationById('conv-1', 'user-1');

      expect(result).toEqual(mockConversation);
    });

    it('should throw NotFoundException if conversation not found', async () => {
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(null);

      await expect(service.getConversationById('conv-1', 'user-1'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if user not participant', async () => {
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);

      await expect(service.getConversationById('conv-1', 'user-3'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('markAsRead', () => {
    it('should mark message as read', async () => {
      jest.spyOn(messageRepository, 'findOne').mockResolvedValue(mockMessage as any);
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);
      jest.spyOn(messageRepository, 'update').mockResolvedValue(undefined);

      await service.markAsRead('msg-1', 'user-1');

      expect(messageRepository.update).toHaveBeenCalledWith('msg-1', {
        read_by: expect.arrayContaining(['user-1']),
        read_at: expect.any(Date)
      });
    });
  });

  describe('markConversationAsRead', () => {
    it('should mark all messages in conversation as read', async () => {
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);
      jest.spyOn(messageRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue(undefined)
      } as any);

      await service.markConversationAsRead('conv-1', 'user-1');

      expect(messageRepository.createQueryBuilder).toHaveBeenCalled();
    });
  });

  describe('archiveConversation', () => {
    it('should archive conversation', async () => {
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);
      jest.spyOn(conversationRepository, 'update').mockResolvedValue(undefined);

      await service.archiveConversation('conv-1', 'user-1');

      expect(conversationRepository.update).toHaveBeenCalledWith('conv-1', {
        is_archived_by: expect.arrayContaining(['user-1']),
        archived_at: expect.any(Date)
      });
    });
  });

  describe('blockConversation', () => {
    it('should block conversation', async () => {
      jest.spyOn(conversationRepository, 'findOne').mockResolvedValue(mockConversation as any);
      jest.spyOn(conversationRepository, 'update').mockResolvedValue(undefined);

      await service.blockConversation('conv-1', 'user-1', 'Spam');

      expect(conversationRepository.update).toHaveBeenCalledWith('conv-1', {
        is_blocked_by: expect.arrayContaining(['user-1']),
        blocked_at: expect.any(Date),
        block_reason: 'Spam'
      });
    });
  });

  describe('getMessageAnalytics', () => {
    it('should return message analytics', async () => {
      const mockMessages = [
        { ...mockMessage, type: MessageType.TEXT, created_at: new Date('2024-01-01') },
        { ...mockMessage, id: 'msg-2', type: MessageType.IMAGE, created_at: new Date('2024-01-02') }
      ];

      jest.spyOn(messageRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockMessages),
        getCount: jest.fn().mockResolvedValue(2)
      } as any);

      const result = await service.getMessageAnalytics('user-1');

      expect(result).toHaveProperty('total_messages');
      expect(result).toHaveProperty('messages_by_type');
      expect(result).toHaveProperty('messages_by_status');
      expect(result).toHaveProperty('monthly_trends');
    });
  });


});
