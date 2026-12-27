export class DateUtils {
  static addMonths(date: Date, months: number): Date {
    const newDate = new Date(date);
    newDate.setMonth(newDate.getMonth() + months);
    return newDate;
  }

  static isDateAfter(date1: Date, date2: Date): boolean {
    return date1.getTime() > date2.getTime();
  }

  static isDateEqual(date1: Date, date2: Date): boolean {
    return date1.getTime() === date2.getTime();
  }
}