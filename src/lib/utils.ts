import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export enum device_state {
  standby = 'standby',                // อุปกรณ์พร้อมทำงาน
  reserve = 'reserve',                // อุปกรณ์ถูกจอง
  working = 'working',                // อุปกรณ์ทำงานอยู่
  not_available = 'not available',    // อุปกรณ์ไม่พร้อมใช้งาน (ขาดการติดต่อ server นานเกิน 10 นาที)
  powerOff = 'poweroff',              // อุปกรณ์ถูกปิดอยู่
  error = 'error',                    // อุปกรณ์เกิดข้อผิดพลาด
  finish = 'finish',                  // อุปกรณ์ทำงานเสร็จ
  stop = 'stop',                      // อุปกรณ์หยุดทำงาน
  lock = 'lock',                      // อุปกรณ์ถูกล็อคอยู่
}

export enum tran_status {
  new = 1,                            // รายการใหม่
  paid = 2,                           // ชำระเงินแล้ว
  working = 3,                        // กำลังทำงาน
  finish = 4,                         // สำเร็จ
  cancel = 5,                         // ยกเลิก
  re_new = 6,                         // ถูกทำรายการสั่งเครื่องใหม่
  timeout = 7,                        // หมดเวลาทำรายการ
  error = 8,                          // เกิดข้อผิดพลาด
  failed = 9,                         // ไม่สำเร็จ
}