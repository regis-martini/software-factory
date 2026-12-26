import { Injectable } from '@nestjs/common';

@Injectable()
export class AccountRepository {
  private accounts: any[] = [];

  create(data: any): any {
    return this.accounts.push(data);
  }

  findAll(): any[] {
    return [...this.accounts];
  }

  findById(id: number): any |
  null {
    return this.accounts.find(a => a.id === id) || null;
  }

  update(id: number, data: any): any |
  null {
    const index = this.accounts.findIndex(a => a.id === id);
    if (index !== -1) {
      const updated = {
        ...this.accounts[index],
        ...data
      };
      this.accounts[index] = updated;
      return updated;
    }
    return null;
  }

  delete(id: number): boolean {
    const index = this.accounts.findIndex(a => a.id === id);
    if (index !== -1) {
      this.accounts.splice(index, 1);
      return true;
    }
    return false;
  }
}