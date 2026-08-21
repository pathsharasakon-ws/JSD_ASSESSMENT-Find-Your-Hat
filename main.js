// readline เป็น module ที่มากับ Node.js
// ใช้รับการกดแป้นพิมพ์จาก Terminal
const readline = require('readline');

// สัญลักษณ์ที่ใช้ภายในเกม
const hat = '^';             // หมวกหรือจุดหมาย
const hole = 'O';            // หลุม
const fieldCharacter = '░';  // พื้นที่ที่เดินได้
const pathCharacter = '*';   // ตำแหน่งของผู้เล่น

class Field {
  /*
    constructor รับแผนที่แบบ Array สองมิติ
  */
  constructor(field) {
    // เก็บ reference ของแผนที่
    this.field = field;

    /*
      ค้นหาแถวที่มีตำแหน่งเริ่มต้น *
      เพราะตำแหน่งเริ่มต้นถูกสุ่มและอาจไม่ได้อยู่ที่ (0, 0)
    */
    this.locationY = this.field.findIndex((row) =>
      row.includes(pathCharacter)
    );

    // ถ้าแผนที่ไม่มี * ให้แจ้งข้อผิดพลาด
    if (this.locationY === -1) {
      throw new Error(
        'The field must contain a starting position (*).'
      );
    }

    // ค้นหาคอลัมน์ที่มี *
    this.locationX = this.field[
      this.locationY
    ].indexOf(pathCharacter);
  }

  /*
    แสดงแผนที่ปัจจุบัน

    row.join('') เชื่อมแต่ละช่องภายในแถว
    join('\n') ขึ้นบรรทัดใหม่ระหว่างแถว
  */
  print() {
    const fieldString = this.field
      .map((row) => row.join(''))
      .join('\n');

    console.log(fieldString);
  }

  /*
    ตรวจสอบว่าพิกัดใหม่อยู่นอกแผนที่หรือไม่
  */
  isOutsideField(x, y) {
    return (
      y < 0 ||                   // ออกด้านบน
      y >= this.field.length ||  // ออกด้านล่าง
      x < 0 ||                   // ออกด้านซ้าย
      x >= this.field[y].length  // ออกด้านขวา
    );
  }

  /*
    เริ่มต้นและควบคุมเกม
  */
  runGame() {
    /*
      ตรวจสอบว่าโปรแกรมกำลังทำงานใน Terminal
      เพราะช่อง Output ของ Code Runner อาจรับ keyboard ไม่ได้
    */
    if (!process.stdin.isTTY) {
      console.log(
        '⚠️ Please run the game with: node main.js'
      );
      return;
    }

    // เปิดระบบรับการกดแป้นพิมพ์
    readline.emitKeypressEvents(process.stdin);

    /*
      Raw mode ทำให้รับปุ่มได้ทันที
      โดยผู้เล่นไม่ต้องกด Enter
    */
    process.stdin.setRawMode(true);
    process.stdin.resume();

    // แสดงแผนที่และคำแนะนำก่อนเริ่มเกม
    this.print();
    process.stdout.write(
      'Which way? (W = up | A = Left | S = Down | D = right | Ctrl + C = Close game)'
    );

    /*
      ฟังก์ชันสำหรับจบเกม

      ปิดระบบรับ keyboard และคืนค่า Terminal
      กลับสู่สถานะปกติ
    */
    const endGame = (message) => {
      console.log(`\n${message}`);

      process.stdin.removeListener(
        'keypress',
        handleKeypress
      );

      process.stdin.setRawMode(false);
      process.stdin.pause();
    };

    /*
      ฟังก์ชันนี้ทำงานทุกครั้งที่ผู้เล่นกดปุ่ม
    */
    const handleKeypress = (character, key) => {
      // กด Ctrl + C เพื่อปิดเกม
      if (key.ctrl && key.name === 'c') {
        endGame('👋 Game closed.');
        return;
      }

      /*
        แปลงตัวอักษรเป็นตัวเล็ก
        ทำให้ใช้ได้ทั้ง W และ w
      */
      const direction = character?.toLowerCase();

      /*
        เก็บตำแหน่งใหม่ไว้ชั่วคราว
        เพื่อให้ตรวจสอบก่อนอัปเดตตำแหน่งจริง
      */
      let nextX = this.locationX;
      let nextY = this.locationY;

      /*
        ปุ่มควบคุมแบบ WASD

        W = Up
        A = Left
        S = Down
        D = Right
      */
      switch (direction) {
        case 'w':
          nextY--;
          break;

        case 'a':
          nextX--;
          break;

        case 's':
          nextY++;
          break;

        case 'd':
          nextX++;
          break;

        default:
          // ถ้ากดปุ่มอื่น เกมจะไม่ทำอะไร
          return;
      }

      // แสดงปุ่มที่ผู้เล่นกด
      console.log(direction.toUpperCase());

      /*
        ตรวจสอบขอบเขตก่อนอ่าน field[nextY][nextX]
        เพื่อป้องกัน TypeError
      */
      if (this.isOutsideField(nextX, nextY)) {
        endGame(
          '🚧 You moved outside the field. Game over!'
        );
        return;
      }

      /*
        เก็บค่าของช่องใหม่ก่อนเปลี่ยนเป็น *
        เพื่อให้ตรวจสอบได้ว่าเป็นพื้น หลุม หรือหมวก
      */
      const nextPosition = this.field[nextY][nextX];

      // ถ้าเดินลงหลุม ผู้เล่นแพ้
      if (nextPosition === hole) {
        endGame(
          '🕳️ You fell into a hole. Game over!'
        );
        return;
      }

      /*
        ลบ * ออกจากตำแหน่งเดิม
        ทำให้ไม่มีรอยทางที่เดินผ่านมา
      */
      this.field[this.locationY][this.locationX] =
        fieldCharacter;

      // อัปเดตตำแหน่งผู้เล่น
      this.locationX = nextX;
      this.locationY = nextY;

      // วาง * ที่ตำแหน่งใหม่
      this.field[this.locationY][this.locationX] =
        pathCharacter;

      // แสดงแผนที่หลังจากเคลื่อนที่
      console.log('');
      this.print();

      // ถ้าช่องเดิมเป็นหมวก ผู้เล่นชนะ
      if (nextPosition === hat) {
        endGame(
          '🎩 You found your hat. You win! 🎉'
        );
        return;
      }

      // แสดงคำแนะนำเพื่อรอรับคำสั่งครั้งต่อไป
      process.stdout.write(
        'Which way? (W = up | A = Left | S = Down | D = right | Ctrl + C = Close game)'
      );
    };

    // เริ่มฟังการกดแป้นพิมพ์
    process.stdin.on('keypress', handleKeypress);
  }

  /*
    สุ่มสร้างแผนที่

    height คือความสูง
    width คือความกว้าง
    holePercentage คือสัดส่วนของหลุม

    ตัวอย่าง:
    Field.generateField(15, 30, 0.2)

    จะสร้างแผนที่ขนาด 15 × 30
    โดยมีพื้นที่ประมาณ 20% เป็นหลุม
  */
  static generateField(
    height,
    width,
    holePercentage = 0.2
  ) {
    // ต้องมีช่องสำหรับผู้เล่น หมวก และหลุม
    if (height * width < 3) {
      throw new Error(
        'The field must contain at least three spaces.'
      );
    }

    // ตรวจสอบว่าสัดส่วนของหลุมถูกต้อง
    if (holePercentage < 0 || holePercentage >= 1) {
      throw new Error(
        'The hole percentage must be between 0 and 1.'
      );
    }

    /*
      สร้างแผนที่ว่าง
      ทุกช่องจะเริ่มต้นเป็น ░
    */
    const field = Array.from(
      { length: height },
      () => Array(width).fill(fieldCharacter)
    );

    /*
      สุ่มตำแหน่งเริ่มต้นของผู้เล่น
    */
    const startX = Math.floor(Math.random() * width);
    const startY = Math.floor(Math.random() * height);

    field[startY][startX] = pathCharacter;

    /*
      สุ่มตำแหน่งหมวก
      หมวกต้องไม่ทับตำแหน่งเริ่มต้น
    */
    let hatX;
    let hatY;

    do {
      hatX = Math.floor(Math.random() * width);
      hatY = Math.floor(Math.random() * height);
    } while (hatX === startX && hatY === startY);

    field[hatY][hatX] = hat;

    /*
      คำนวณจำนวนหลุมตามขนาดและเปอร์เซ็นต์

      Math.max() ทำให้มีหลุมอย่างน้อยหนึ่งหลุม
      Math.min() ป้องกันไม่ให้หลุมเต็มแผนที่
    */
    const totalSpaces = height * width;

    const numberOfHoles = Math.min(
      Math.max(
        1,
        Math.floor(totalSpaces * holePercentage)
      ),
      totalSpaces - 2
    );

    let holesPlaced = 0;

    // สุ่มตำแหน่งหลุม
    while (holesPlaced < numberOfHoles) {
      const randomX = Math.floor(
        Math.random() * width
      );

      const randomY = Math.floor(
        Math.random() * height
      );

      /*
        วางหลุมได้เฉพาะบนพื้นที่ว่าง
        จึงไม่ทับผู้เล่น หมวก หรือหลุมเดิม
      */
      if (
        field[randomY][randomX] === fieldCharacter
      ) {
        field[randomY][randomX] = hole;
        holesPlaced++;
      }
    }

    // คืนค่าแผนที่แบบ Array สองมิติ
    return field;
  }
}

/*
  สร้างแผนที่สุ่ม:

  15 คือความสูง
  30 คือความกว้าง
  0.2 คือพื้นที่ประมาณ 20% เป็นหลุม
*/
const myField = new Field(
  Field.generateField(15, 30, 0.2)
);

// เริ่มเกม
myField.runGame();