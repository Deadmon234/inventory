import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

// Valide les identifiants transmis au point de connexion.
export class LoginDto {
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}

// export class GoogleLoginDto { ... }

// Valide l’adresse associée à une demande de réinitialisation.
export class ForgotPasswordDto {
  @IsEmail()
  @MaxLength(255)
  email!: string;
}

// Valide le jeton à usage unique et le mot de passe de remplacement.
export class ResetPasswordDto {
  @IsString()
  @Matches(/^[a-f\d]{64}$/i)
  token!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password!: string;
}
