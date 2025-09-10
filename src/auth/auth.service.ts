import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { LoginDto, RegisterDto } from './dtos';
import { RpcException } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from './interfaces';
import { envs } from 'src/config';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(createAuthDto: RegisterDto) {
    try {
      const createdUser = await this.prisma.user.create({
        data: {
          name: createAuthDto.name,
          email: createAuthDto.email,
          password: await bcrypt.hash(createAuthDto.password, 10),
        },
      });
      const { password, ...user } = createdUser;
      return user;
    } catch (error) {
      if ((error as Error).message.includes('User_email_key')) {
        this.logger.error('Registration failed', 'Email already exists');
        throw new RpcException(
          new ConflictException({
            message: 'Email already exists',
            service: 'AUTH',
          }),
        );
      }

      throw new RpcException(error);
    }
  }

  async login(loginDto: LoginDto) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { email: loginDto.email },
      });
      if (!user) {
        this.logger.error('Login failed', 'User not found');
        throw new RpcException(
          new NotFoundException({
            message: 'User not found',
            service: 'AUTH',
          }),
        );
      }

      const isPasswordValid = await bcrypt.compare(
        loginDto.password,
        user.password,
      );
      if (!isPasswordValid) {
        this.logger.error('Login failed', 'Invalid password');
        throw new RpcException(
          new BadRequestException({
            message: 'Invalid password',
            service: 'AUTH',
          }),
        );
      }
      const { password, ...result } = user;
      return {
        data: result,
        token: await this.signToken({
          id: user.id,
          email: user.email,
          name: user.name,
        }),
      };
    } catch (error) {
      this.logger.error('Login failed', (error as Error).message);
      if (!(error instanceof RpcException)) {
        throw new RpcException(error);
      } else {
        throw error;
      }
    }
  }

  async signToken(payload: JwtPayload) {
    return this.jwtService.sign(payload);
  }

  async verify(token: unknown) {
    try {
      let auxiliaryToken: string;
      if (typeof token === 'string') {
        auxiliaryToken = token;
      } else {
        if ('token' in (token as object)) {
          auxiliaryToken = (token as { token: string }).token;
        } else {
          throw new Error('Invalid token format');
        }
      }
      const { sub, iat, exp, ...user } = this.jwtService.verify(
        auxiliaryToken,
        {
          secret: envs.jwtSecret,
        },
      );
      const newToken = await this.signToken(user);
      return { user: user, token: newToken };
    } catch (error) {
      this.logger.error('Token verification failed', (error as Error).message);
      return new RpcException(
        new UnauthorizedException({
          message: 'Invalid token',
          service: 'AUTH',
        }),
      );
    }
  }
}
