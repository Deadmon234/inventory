import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  // Fournit le texte de réponse utilisé par la route de démonstration.
  getHello(): string {
    return 'Hello World!';
  }
}
