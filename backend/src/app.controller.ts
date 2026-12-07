import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // Expose la route de démonstration par défaut de NestJS.
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
