import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { RegisterDto } from './dtos/register.dto';
import { LoginDto } from './dtos/login.dto';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @MessagePattern({ cmd: 'register' })
  register(@Payload() registerDto: RegisterDto) {
    this.logger.log('Registering user', registerDto.email);
    return this.authService.register(registerDto);
  }

  @MessagePattern({ cmd: 'login' })
  login(@Payload() loginDto: LoginDto) {
    this.logger.log('Logging in user', loginDto.email);
    return this.authService.login(loginDto);
  }

  @MessagePattern({ cmd: 'verify' })
  verify(@Payload() token: unknown) {
    this.logger.log('Verifying token', token);
    return this.authService.verify(token);
  }
}
