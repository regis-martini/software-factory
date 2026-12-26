import { Test, TestingModule } from '@nestjs/testing';
import { AccountsService } from './accounts.service';

describe('AccountsService', () => {
  let service: AccountsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AccountsService]
    }).compile();

    service = module.get<AccountsService>(AccountsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create an account', () => {
    const account = service.createAccount({
      id: '1',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      dob: '1990-01-01',
      address: '123 Main St'
    });
    expect(account).toEqual({
      id: '1',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      dob: '1990-01-01',
      address: '123 Main St'
    });
  });

  it('should get all accounts', () => {
    service.createAccount({ id: '1', firstName: 'John' });
    service.createAccount({ id: '2', firstName: 'Jane' });
    expect(service.getAccounts()).toEqual([
      { id: '1', firstName: 'John' },
      { id: '2', firstName: 'Jane' }
    ]);
  });

  it('should update an account', () => {
    const account = service.createAccount({ id: '1', firstName: 'John' });
    const updated = service.updateAccount('1', { lastName: 'Doe' });
    expect(updated).toEqual({
      id: '1',
      firstName: 'John',
      lastName: 'Doe'
    });
  });

  it('should delete an account', () => {
    service.createAccount({ id: '1' });
    expect(service.deleteAccount('1')).toBe(true);
    expect(service.getAccounts()).toEqual([]);
  });
});